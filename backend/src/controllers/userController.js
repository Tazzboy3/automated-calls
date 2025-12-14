const { supabase } = require('../config/database');
const logger = require('../utils/logger');

/**
 * Get current user profile
 */
async function getProfile(req, res) {
    try {
        res.json(req.user);
    } catch (error) {
        logger.error('Get profile error:', error);
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
}

/**
 * Update user profile
 */
async function updateProfile(req, res) {
    try {
        const { business_name, auto_reply_enabled, phone_number } = req.body;
        const userId = req.user.id;

        const updateData = {};
        if (business_name !== undefined) updateData.business_name = business_name;
        if (auto_reply_enabled !== undefined) updateData.auto_reply_enabled = auto_reply_enabled;
        if (phone_number !== undefined) updateData.phone_number = phone_number;

        const { data, error } = await supabase
            .from('users')
            .update(updateData)
            .eq('id', userId)
            .select()
            .single();

        if (error) throw error;

        res.json(data);
    } catch (error) {
        logger.error('Update profile error:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
}

/**
 * Get blocked numbers
 */
async function getBlockedNumbers(req, res) {
    try {
        const userId = req.user.id;

        const { data, error } = await supabase
            .from('blocked_numbers')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.json(data);
    } catch (error) {
        logger.error('Get blocked numbers error:', error);
        res.status(500).json({ error: 'Failed to fetch blocked numbers' });
    }
}

/**
 * Block a phone number
 */
async function blockNumber(req, res) {
    try {
        const { phone_number, reason } = req.body;
        const userId = req.user.id;

        const { data, error } = await supabase
            .from('blocked_numbers')
            .insert({
                user_id: userId,
                phone_number,
                reason
            })
            .select()
            .single();

        if (error) {
            if (error.code === '23505') {
                return res.status(409).json({ error: 'Number already blocked' });
            }
            throw error;
        }

        res.status(201).json(data);
    } catch (error) {
        logger.error('Block number error:', error);
        res.status(500).json({ error: 'Failed to block number' });
    }
}

/**
 * Unblock a phone number
 */
async function unblockNumber(req, res) {
    try {
        const { number } = req.params;
        const userId = req.user.id;

        const { error } = await supabase
            .from('blocked_numbers')
            .delete()
            .eq('user_id', userId)
            .eq('phone_number', decodeURIComponent(number));

        if (error) throw error;

        res.status(204).send();
    } catch (error) {
        logger.error('Unblock number error:', error);
        res.status(500).json({ error: 'Failed to unblock number' });
    }
}

/**
 * Get user statistics
 */
async function getStats(req, res) {
    try {
        const userId = req.user.id;

        // Mock mode - return sample stats
        if (userId.startsWith('mock-')) {
            return res.json({
                total_missed_calls: 0,
                missed_calls_today: 0,
                total_messages_sent: 0,
                total_messages_failed: 0,
                sms_credits_remaining: req.user.sms_credits || 100
            });
        }

        // Get counts from Supabase
        const [missedCalls, sentMessages, failedMessages] = await Promise.all([
            supabase
                .from('missed_calls')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', userId),
            supabase
                .from('sent_messages')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', userId)
                .eq('status', 'sent'),
            supabase
                .from('sent_messages')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', userId)
                .eq('status', 'failed')
        ]);

        res.json({
            total_missed_calls: missedCalls.count || 0,
            missed_calls_today: 0, // TODO: Add today's count
            total_messages_sent: sentMessages.count || 0,
            total_messages_failed: failedMessages.count || 0,
            sms_credits_remaining: req.user.sms_credits
        });
    } catch (error) {
        logger.error('Get stats error:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    }
}

module.exports = {
    getProfile,
    updateProfile,
    getBlockedNumbers,
    blockNumber,
    unblockNumber,
    getStats
};
