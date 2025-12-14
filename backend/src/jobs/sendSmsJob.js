const smsService = require('../services/smsService');
const { supabase } = require('../config/database');
const logger = require('../utils/logger');
const { MESSAGE_STATUS } = require('../utils/constants');

/**
 * SMS Send Job Processor
 * @param {object} job - Bull job object with data
 */
async function sendSmsJob(job) {
    const {
        messageId,
        recipientNumber,
        messageContent,
        userId
    } = job.data;

    logger.info('Processing SMS job:', { messageId, recipientNumber });

    try {
        // Send SMS
        const result = await smsService.sendSms(recipientNumber, messageContent);

        // Update message record in database
        const updateData = {
            status: result.success ? MESSAGE_STATUS.SENT : MESSAGE_STATUS.FAILED,
            provider: result.provider,
            provider_message_id: result.messageId,
            sent_at: result.success ? new Date().toISOString() : null,
            error_message: result.error || null
        };

        await supabase
            .from('sent_messages')
            .update(updateData)
            .eq('id', messageId);

        if (!result.success) {
            // Throw error to trigger retry
            const error = new Error(result.error || 'SMS sending failed');
            error.isRetryable = true;
            throw error;
        }

        return result;
    } catch (error) {
        logger.error('SMS job error:', { messageId, error: error.message });

        // Update status to failed if all retries exhausted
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

module.exports = sendSmsJob;
