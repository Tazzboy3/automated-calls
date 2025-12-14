const { supabase } = require('../config/database');
const { isSupabaseConfigured } = require('../middleware/auth');
const { queueSms, queueWhatsApp } = require('../services/queueService');
const templateService = require('../services/templateService');
const logger = require('../utils/logger');
const { MESSAGE_STATUS, CHANNELS } = require('../utils/constants');
const { v4: uuidv4 } = require('uuid');

/**
 * Report a missed call (from Android app)
 */
async function reportMissedCall(req, res) {
    try {
        const { caller_number, caller_name, call_time, device_id } = req.body;
        const userId = req.user.id;

        // Check if user has auto-reply enabled
        if (!req.user.auto_reply_enabled) {
            return res.status(200).json({
                id: null,
                message_queued: false,
                reason: 'Auto-reply disabled'
            });
        }

        // Check if number is blocked
        const { data: blocked } = await supabase
            .from('blocked_numbers')
            .select('id')
            .eq('user_id', userId)
            .eq('phone_number', caller_number)
            .single();

        if (blocked) {
            return res.status(200).json({
                id: null,
                message_queued: false,
                reason: 'Number blocked'
            });
        }

        // Check for duplicate (same number within last hour)
        const oneHourAgo = new Date(Date.now() - 3600000).toISOString();
        const { data: recentCall } = await supabase
            .from('missed_calls')
            .select('id')
            .eq('user_id', userId)
            .eq('caller_number', caller_number)
            .gte('call_time', oneHourAgo)
            .single();

        if (recentCall) {
            return res.status(429).json({
                error: 'Duplicate call detected, rate limited'
            });
        }

        // Record missed call
        const { data: missedCall, error: callError } = await supabase
            .from('missed_calls')
            .insert({
                user_id: userId,
                caller_number,
                caller_name,
                call_time,
                device_id,
                processed: false
            })
            .select()
            .single();

        if (callError) throw callError;

        // Get user's default template
        const { data: template } = await supabase
            .from('message_templates')
            .select('*')
            .eq('user_id', userId)
            .eq('is_default', true)
            .single();

        // Generate message
        const messageContent = templateService.generateMissedCallMessage(
            template?.content || templateService.getDefaultSmsTemplate(),
            {
                callerName: caller_name,
                callerNumber: caller_number,
                businessName: req.user.business_name,
                callTime: call_time
            }
        );

        // Create message record
        const messageId = uuidv4();
        const { error: msgError } = await supabase
            .from('sent_messages')
            .insert({
                id: messageId,
                user_id: userId,
                missed_call_id: missedCall.id,
                recipient_number: caller_number,
                channel: CHANNELS.SMS,
                template_id: template?.id,
                message_content: messageContent,
                status: MESSAGE_STATUS.PENDING
            });

        if (msgError) throw msgError;

        // Queue SMS job
        await queueSms({
            messageId,
            recipientNumber: caller_number,
            messageContent,
            userId
        });

        // Mark missed call as processed
        await supabase
            .from('missed_calls')
            .update({ processed: true })
            .eq('id', missedCall.id);

        res.status(202).json({
            id: missedCall.id,
            message_queued: true,
            estimated_send_time: new Date(Date.now() + 5000).toISOString()
        });
    } catch (error) {
        logger.error('Report missed call error:', error);
        res.status(500).json({ error: 'Failed to process missed call' });
    }
}

/**
 * Get missed call history
 */
async function getMissedCalls(req, res) {
    try {
        const { page = 1, limit = 20, from_date, to_date } = req.query;
        const userId = req.user.id;
        const offset = (page - 1) * limit;

        // Mock mode - return empty array
        if (!isSupabaseConfigured()) {
            // Note: In a real mock implementation, we would return data from a mockCalls Map
            // For now, consistent with original behavior of just returning empty or ad-hoc
            return res.json({
                data: [],
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: 0,
                    total_pages: 0
                }
            });
        }

        let query = supabase
            .from('missed_calls')
            .select('*, sent_messages(id, status)', { count: 'exact' })
            .eq('user_id', userId)
            .order('call_time', { ascending: false })
            .range(offset, offset + limit - 1);

        if (from_date) {
            query = query.gte('call_time', from_date);
        }
        if (to_date) {
            query = query.lte('call_time', to_date);
        }

        const { data, error, count } = await query;

        if (error) throw error;

        // Format response
        const formattedData = data.map(call => ({
            id: call.id,
            caller_number: call.caller_number,
            caller_name: call.caller_name,
            call_time: call.call_time,
            processed: call.processed,
            message_sent: call.sent_messages?.length > 0,
            message_status: call.sent_messages?.[0]?.status
        }));

        res.json({
            data: formattedData,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                total_pages: Math.ceil(count / limit)
            }
        });
    } catch (error) {
        logger.error('Get missed calls error:', error);
        res.status(500).json({ error: 'Failed to fetch missed calls' });
    }
}

module.exports = { reportMissedCall, getMissedCalls };
