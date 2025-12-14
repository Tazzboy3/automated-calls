const jwt = require('jsonwebtoken');
const { supabase } = require('../config/database');
const logger = require('../utils/logger');

// In-memory store for mock users (shared with authController)
// This is populated by authController when users register in mock mode
const mockUsers = new Map();

/**
 * Check if Supabase is properly configured
 */
function isSupabaseConfigured() {
    return process.env.SUPABASE_URL &&
        process.env.SUPABASE_SERVICE_KEY &&
        !process.env.SUPABASE_URL.includes('your-project');
}

/**
 * Get mock users map (for use by authController)
 */
function getMockUsers() {
    return mockUsers;
}

/**
 * Authenticate requests using JWT
 */
async function authenticate(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'No token provided' });
        }

        const token = authHeader.split(' ')[1];

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Development mode - use mock storage
            if (!isSupabaseConfigured()) {
                // Find mock user by ID
                let foundUser = null;
                for (const [email, user] of mockUsers.entries()) {
                    if (user.id === decoded.userId) {
                        foundUser = user;
                        break;
                    }
                }

                if (!foundUser) {
                    return res.status(401).json({ error: 'User not found' });
                }

                // Sanitize user data (don't expose password)
                req.user = {
                    id: foundUser.id,
                    email: foundUser.email,
                    phone_number: foundUser.phone_number,
                    business_name: foundUser.business_name,
                    auto_reply_enabled: foundUser.auto_reply_enabled,
                    sms_credits: foundUser.sms_credits
                };
                return next();
            }

            // Production mode - Verify user still exists in Supabase
            const { data: user, error } = await supabase
                .from('users')
                .select('id, email, phone_number, business_name, auto_reply_enabled, sms_credits')
                .eq('id', decoded.userId)
                .single();

            if (error || !user) {
                return res.status(401).json({ error: 'User not found' });
            }

            req.user = user;
            next();
        } catch (err) {
            if (err.name === 'TokenExpiredError') {
                return res.status(401).json({ error: 'Token expired' });
            }
            return res.status(401).json({ error: 'Invalid token' });
        }
    } catch (error) {
        logger.error('Auth middleware error:', error);
        return res.status(500).json({ error: 'Authentication error' });
    }
}

/**
 * Optional authentication - attaches user if token exists
 */
async function optionalAuth(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next();
    }

    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const { data: user } = await supabase
            .from('users')
            .select('id, email, phone_number, business_name')
            .eq('id', decoded.userId)
            .single();

        if (user) {
            req.user = user;
        }
    } catch {
        // Ignore errors for optional auth
    }

    next();
}

module.exports = { authenticate, optionalAuth, getMockUsers, isSupabaseConfigured };
