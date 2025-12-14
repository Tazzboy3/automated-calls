const { supabase } = require('../config/database');
const logger = require('../utils/logger');
const { MESSAGE_STATUS } = require('../utils/constants');

/**
 * Handle WhatsApp status webhook
 * POST /webhooks/whatsapp
 */
async function whatsappWebhook(req, res) {
    try {
        const { statuses, messages } = req.body.entry?.[0]?.changes?.[0]?.value || {};

        // Handle status updates
        if (statuses) {
            for (const status of statuses) {
                const { id, status: msgStatus, timestamp } = status;

                logger.info('WhatsApp status update:', { id, msgStatus });

                const statusMap = {
                    'sent': MESSAGE_STATUS.SENT,
                    'delivered': MESSAGE_STATUS.DELIVERED,
                    'read': MESSAGE_STATUS.READ,
                    'failed': MESSAGE_STATUS.FAILED
                };

                const newStatus = statusMap[msgStatus] || MESSAGE_STATUS.PENDING;

                await supabase
                    .from('sent_messages')
                    .update({
                        status: newStatus,
                        delivered_at: newStatus === MESSAGE_STATUS.DELIVERED
                            ? new Date(parseInt(timestamp) * 1000).toISOString()
                            : null
                    })
                    .eq('provider_message_id', id);
            }
        }

        // Handle incoming messages (for future reply handling)
        if (messages) {
            for (const message of messages) {
                logger.info('Incoming WhatsApp message:', {
                    from: message.from,
                    type: message.type,
                    text: message.text?.body
                });
                // Could implement inbound message handling here
            }
        }

        res.status(200).send('OK');
    } catch (error) {
        logger.error('WhatsApp webhook error:', error);
        res.status(500).send('Error');
    }
}

/**
 * WhatsApp webhook verification (GET request)
 */
function verifyWhatsappWebhook(req, res) {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
        logger.info('WhatsApp webhook verified');
        res.status(200).send(challenge);
    } else {
        res.status(403).send('Forbidden');
    }
}

module.exports = { whatsappWebhook, verifyWhatsappWebhook };
