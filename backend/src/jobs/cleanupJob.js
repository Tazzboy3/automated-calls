const { supabase } = require('../config/database');
const logger = require('../utils/logger');

/**
 * Cleanup old records job
 * Runs periodically to remove old data and keep database size manageable
 */
async function cleanupJob() {
    const retentionDays = parseInt(process.env.DATA_RETENTION_DAYS) || 90;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    logger.info('Running cleanup job:', { retentionDays, cutoffDate });

    try {
        // Delete old sent messages
        const { data: deletedMessages, error: msgError } = await supabase
            .from('sent_messages')
            .delete()
            .lt('created_at', cutoffDate.toISOString())
            .select('id');

        if (msgError) throw msgError;

        // Delete old missed calls (that have been processed)
        const { data: deletedCalls, error: callError } = await supabase
            .from('missed_calls')
            .delete()
            .lt('created_at', cutoffDate.toISOString())
            .eq('processed', true)
            .select('id');

        if (callError) throw callError;

        // Delete old activity logs
        const { data: deletedLogs, error: logError } = await supabase
            .from('activity_log')
            .delete()
            .lt('created_at', cutoffDate.toISOString())
            .select('id');

        if (logError) throw logError;

        const result = {
            messagesDeleted: deletedMessages?.length || 0,
            callsDeleted: deletedCalls?.length || 0,
            logsDeleted: deletedLogs?.length || 0
        };

        logger.info('Cleanup completed:', result);
        return result;
    } catch (error) {
        logger.error('Cleanup job error:', error);
        throw error;
    }
}

module.exports = cleanupJob;
