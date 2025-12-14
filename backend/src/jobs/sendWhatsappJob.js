const whatsappService = require('../services/whatsappService');
const { supabase } = require('../config/database');
const logger = require('../utils/logger');
const { MESSAGE_STATUS } = require('../utils/constants');

/**
 * WhatsApp Send Job Processor
 * @param {object} job - Bull job object with data
 */
async function sendWhatsappJob(job) {
    const {
        messageId,
        recipientNumber,
        templateName,
        templateVariables,
        userId
    } = job.data;

    logger.info('Processing WhatsApp job:', { messageId, recipientNumber });

    try {
        // Send WhatsApp template message
        const result = await whatsappService.sendTemplate(
            recipientNumber,
            templateName,
            templateVariables
        );

        // Update message record
        const updateData = {
            status: result.success ? MESSAGE_STATUS.SENT : MESSAGE_STATUS.FAILED,
            provider: 'whatsapp',
            provider_message_id: result.messageId,
            sent_at: result.success ? new Date().toISOString() : null,
            error_message: result.error || null
        };

        await supabase
            .from('sent_messages')
            .update(updateData)
            .eq('id', messageId);

        if (!result.success) {
            const error = new Error(result.error || 'WhatsApp sending failed');
            error.isRetryable = true;
            throw error;
        }

        return result;
    } catch (error) {
        logger.error('WhatsApp job error:', { messageId, error: error.message });

        if (job.attemptsMade >= job.opts.attempts - 1) {
            await supabase
                .from('sent_messages')
                .update({
                    status: MESSAGE_STATUS.FAILED,
                    error_message: error.message
                })
                .eq('id', messageId);
        }

        throw error;
    }
}

module.exports = sendWhatsappJob;
