const { supabase } = require('../config/database');
const { queueSms } = require('../services/queueService');
const logger = require('../utils/logger');

/**
 * Get sent message history
 */
const { isSupabaseConfigured } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

// Mock messages store
const mockMessages = new Map();

/**
 * Get sent message history
 */
async function getMessages(req, res) {
    try {
        const { page = 1, limit = 20, status, channel } = req.query;
        const userId = req.user.id;
        const offset = (page - 1) * limit;

        if (!isSupabaseConfigured()) {
            let messages = Array.from(mockMessages.values())
                .filter(m => m.user_id === userId)
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

            if (status) messages = messages.filter(m => m.status === status);
            if (channel) messages = messages.filter(m => m.channel === channel);

            const paginated = messages.slice(offset, offset + limit);

            return res.json({
                data: paginated,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: messages.length,
                    total_pages: Math.ceil(messages.length / limit)
                }
            });
        }

        let query = supabase
            .from('sent_messages')
            .select('*', { count: 'exact' })
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);

        if (status) {
            query = query.eq('status', status);
        }
        if (channel) {
            query = query.eq('channel', channel);
        }

        const { data, error, count } = await query;

        if (error) throw error;

        res.json({
            data,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                total_pages: Math.ceil(count / limit)
            }
        });
    } catch (error) {
        logger.error('Get messages error:', error);
        res.status(500).json({ error: 'Failed to fetch messages' });
    }
}

/**
 * Get single message details
 */
async function getMessage(req, res) {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        if (!isSupabaseConfigured()) {
            const message = mockMessages.get(id);
            if (!message || message.user_id !== userId) {
                return res.status(404).json({ error: 'Message not found' });
            }
            return res.json(message);
        }

        const { data, error } = await supabase
            .from('sent_messages')
            .select('*, missed_calls(*), message_templates(*)')
            .eq('id', id)
            .eq('user_id', userId)
            .single();

        if (error || !data) {
            return res.status(404).json({ error: 'Message not found' });
        }

        res.json(data);
    } catch (error) {
        logger.error('Get message error:', error);
        res.status(500).json({ error: 'Failed to fetch message' });
    }
}

/**
 * Resend a failed message
 */
async function resendMessage(req, res) {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        if (!isSupabaseConfigured()) {
            const message = mockMessages.get(id);
            if (!message || message.user_id !== userId) {
                return res.status(404).json({ error: 'Message not found' });
            }

            if (message.status === 'delivered') {
                return res.status(400).json({ error: 'Message already delivered' });
            }

            // Update status
            message.status = 'pending';
            message.error_message = null;
            message.sent_at = null;
            mockMessages.set(id, message);

            // Mock queue
            logger.info(`Mock resend queued for message ${id}`);

            return res.status(202).json({ message: 'Message queued for resend' });
        }

        const { data: message, error } = await supabase
            .from('sent_messages')
            .select('*')
            .eq('id', id)
            .eq('user_id', userId)
            .single();

        if (error || !message) {
            return res.status(404).json({ error: 'Message not found' });
        }

        if (message.status === 'delivered') {
            return res.status(400).json({ error: 'Message already delivered' });
        }

        // Reset status and re-queue
        await supabase
            .from('sent_messages')
            .update({
                status: 'pending',
                error_message: null,
                sent_at: null
            })
            .eq('id', id);

        await queueSms({
            messageId: id,
            recipientNumber: message.recipient_number,
            messageContent: message.message_content,
            userId
        });

        res.status(202).json({ message: 'Message queued for resend' });
    } catch (error) {
        logger.error('Resend message error:', error);
        res.status(500).json({ error: 'Failed to resend message' });
    }
}

module.exports = { getMessages, getMessage, resendMessage };
