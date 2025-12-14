const { supabase } = require('../config/database');
const logger = require('../utils/logger');
const { MESSAGE_STATUS } = require('../utils/constants');

/**
 * Handle Plivo delivery status webhook
 * POST /webhooks/sms/plivo
 */
async function plivoWebhook(req, res) {
    try {
        const { MessageUUID, Status, ErrorCode } = req.body;

        logger.info('Plivo webhook received:', { MessageUUID, Status });

        // Map Plivo status to our status
        const statusMap = {
            'sent': MESSAGE_STATUS.SENT,
            'delivered': MESSAGE_STATUS.DELIVERED,
            'undelivered': MESSAGE_STATUS.FAILED,
            'failed': MESSAGE_STATUS.FAILED,
            'rejected': MESSAGE_STATUS.FAILED
        };

        const newStatus = statusMap[Status?.toLowerCase()] || MESSAGE_STATUS.PENDING;

        // Update message status
        const { error } = await supabase
            .from('sent_messages')
            .update({
                status: newStatus,
                delivered_at: newStatus === MESSAGE_STATUS.DELIVERED ? new Date().toISOString() : null,
                error_message: ErrorCode ? `Error code: ${ErrorCode}` : null
            })
            .eq('provider_message_id', MessageUUID);

        if (error) {
            logger.error('Failed to update message status:', error);
        }

        res.status(200).send('OK');
    } catch (error) {
        logger.error('Plivo webhook error:', error);
        res.status(500).send('Error');
    }
}

module.exports = { plivoWebhook };
