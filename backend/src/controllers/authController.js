const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { supabase } = require('../config/database');
const logger = require('../utils/logger');
const { getMockUsers, isSupabaseConfigured } = require('../middleware/auth');
const localDb = require('../services/localDb');

/**
 * Register new user
 */
async function register(req, res) {
    try {
        const { email, password, phone_number, business_name } = req.body;

        // Development mode - use local DB
        if (!isSupabaseConfigured()) {
            logger.warn('Supabase not configured - using local DB');

            // Check if email already exists
            const existingUser = localDb.findOne('users', { email });
            if (existingUser) {
                return res.status(409).json({ error: 'Email already registered' });
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);

            // Create user
            const userId = 'local-' + Date.now();
            const user = {
                id: userId,
                email,
                phone_number,
                business_name,
                auto_reply_enabled: true,
                sms_credits: 100,
                password: hashedPassword,
                created_at: new Date().toISOString()
            };

            localDb.insert('users', user);

            // Create default template for new user
            const defaultTemplate = {
                id: 'template-default-' + userId,
                user_id: userId,
                name: 'Default Response',
                content: `Hi {{caller_name}}! Thanks for calling {{business_name}}. We missed your call but we value your time! We'll get back to you ASAP. Reply STOP to opt out.`,
                channel: 'sms',
                is_default: true,
                created_at: new Date().toISOString()
            };
            localDb.insert('templates', defaultTemplate);

            // Generate tokens
            const tokens = generateTokens(userId);

            logger.info(`Local user registered: ${email}`);

            return res.status(201).json({
                ...tokens,
                user: sanitizeUser(user)
            });
        }

        // Production mode - use Supabase
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user in Supabase Auth
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
            email,
            password,
            email_confirm: true
        });

        if (authError) {
            if (authError.message.includes('already registered')) {
                return res.status(409).json({ error: 'Email already registered' });
            }
            throw authError;
        }

        // Create user profile in users table
        const { data: user, error: userError } = await supabase
            .from('users')
            .insert({
                id: authData.user.id,
                email,
                phone_number,
                business_name,
                auto_reply_enabled: true,
                sms_credits: 100 // Starting credits
            })
            .select()
            .single();

        if (userError) throw userError;

        // Generate tokens
        const tokens = generateTokens(user.id);

        // Create default template
        await supabase.from('message_templates').insert({
            user_id: user.id,
            name: 'Default Response',
            content: `Hi{{caller_name}}! Thanks for calling {{business_name}}. We missed your call but we value your time! We'll get back to you ASAP. Reply STOP to opt out.`,
            channel: 'sms',
            is_default: true
        });

        res.status(201).json({
            ...tokens,
            user: sanitizeUser(user)
        });
    } catch (error) {
        logger.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed: ' + error.message });
    }
}

/**
 * User login
 */
async function login(req, res) {
    try {
        const { email, password } = req.body;

        // Development mode - use local DB
        if (!isSupabaseConfigured()) {
            logger.warn('Supabase not configured - using local DB');

            const user = localDb.findOne('users', { email });
            if (!user) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            // Verify password
            const isValid = await bcrypt.compare(password, user.password);
            if (!isValid) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            // Generate tokens
            const tokens = generateTokens(user.id);

            logger.info(`Local user logged in: ${email}`);

            return res.json({
                ...tokens,
                user: sanitizeUser(user)
            });
        }

        // Production mode - Authenticate with Supabase
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (authError) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Get user profile
        const { data: user, error: userError } = await supabase
            .from('users')
            .select('*')
            .eq('id', authData.user.id)
            .single();

        if (userError || !user) {
            return res.status(401).json({ error: 'User not found' });
        }

        // Generate tokens
        const tokens = generateTokens(user.id);

        // Log activity
        await logActivity(user.id, 'login', { ip: req.ip });

        res.json({
            ...tokens,
            user: sanitizeUser(user)
        });
    } catch (error) {
        logger.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
}

/**
 * Refresh access token
 */
async function refresh(req, res) {
    try {
        const tokens = generateTokens(req.user.id);
        res.json(tokens);
    } catch (error) {
        logger.error('Token refresh error:', error);
        res.status(500).json({ error: 'Token refresh failed' });
    }
}

/**
 * Logout (client-side token removal, optional server-side logging)
 */
async function logout(req, res) {
    try {
        await logActivity(req.user.id, 'logout', { ip: req.ip });
        res.json({ message: 'Logged out successfully' });
    } catch (error) {
        logger.error('Logout error:', error);
        res.status(500).json({ error: 'Logout failed' });
    }
}

// Helper functions
function generateTokens(userId) {
    const accessToken = jwt.sign(
        { userId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const refreshToken = jwt.sign(
        { userId, type: 'refresh' },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }
    );

    return {
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_in: 7 * 24 * 60 * 60 // 7 days in seconds
    };
}

function sanitizeUser(user) {
    const { id, email, phone_number, business_name, auto_reply_enabled, sms_credits, created_at } = user;
    return { id, email, phone_number, business_name, auto_reply_enabled, sms_credits, created_at };
}

async function logActivity(userId, action, details) {
    try {
        await supabase.from('activity_log').insert({
            user_id: userId,
            action,
            details,
            ip_address: details.ip
        });
    } catch (error) {
        logger.warn('Failed to log activity:', error);
    }
}

module.exports = { register, login, refresh, logout };
