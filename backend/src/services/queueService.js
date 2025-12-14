const Queue = require('bull');
const { queueOptions } = require('../config/redis');
const logger = require('../utils/logger');

// Message queues
let smsQueue = null;
let whatsappQueue = null;

/**
 * Initialize message queues
 */
async function initializeQueue() {
    try {
        smsQueue = new Queue('sms-queue', queueOptions);
        whatsappQueue = new Queue('whatsapp-queue', queueOptions);

        // Load processors
        const sendSmsJob = require('../jobs/sendSmsJob');
        const sendWhatsappJob = require('../jobs/sendWhatsappJob');

        // Process SMS jobs
        smsQueue.process(async (job) => {
            return await sendSmsJob(job);
        });

        // Process WhatsApp jobs
        whatsappQueue.process(async (job) => {
            return await sendWhatsappJob(job);
        });

        // Event handlers
        smsQueue.on('completed', (job) => {
            logger.info('SMS job completed:', { jobId: job.id });
        });

        smsQueue.on('failed', (job, err) => {
            logger.error('SMS job failed:', { jobId: job.id, error: err.message });
        });

        whatsappQueue.on('completed', (job) => {
            logger.info('WhatsApp job completed:', { jobId: job.id });
        });

        whatsappQueue.on('failed', (job, err) => {
            logger.error('WhatsApp job failed:', { jobId: job.id, error: err.message });
        });

        logger.info('Message queues initialized');
    } catch (error) {
        logger.error('Failed to initialize queues:', error);
        // Continue without queues in development
        if (process.env.NODE_ENV === 'production') {
            throw error;
        }
    }
}

/**
 * Add SMS job to queue
 * @param {object} data - Job data
 * @param {object} options - Bull job options
 */
async function queueSms(data, options = {}) {
    if (!smsQueue) {
        logger.warn('SMS queue not initialized, processing immediately');
        const sendSmsJob = require('../jobs/sendSmsJob');
        return await sendSmsJob({ data });
    }

    const job = await smsQueue.add(data, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        ...options
    });

    return job;
}

/**
 * Add WhatsApp job to queue
 */
async function queueWhatsApp(data, options = {}) {
    if (!whatsappQueue) {
        logger.warn('WhatsApp queue not initialized, processing immediately');
        const sendWhatsappJob = require('../jobs/sendWhatsappJob');
        return await sendWhatsappJob({ data });
    }

    const job = await whatsappQueue.add(data, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        ...options
    });

    return job;
}

/**
 * Get queue statistics
 */
async function getQueueStats() {
    const stats = {};

    if (smsQueue) {
        const [waiting, active, completed, failed] = await Promise.all([
            smsQueue.getWaitingCount(),
            smsQueue.getActiveCount(),
            smsQueue.getCompletedCount(),
            smsQueue.getFailedCount()
        ]);
        stats.sms = { waiting, active, completed, failed };
    }

    if (whatsappQueue) {
        const [waiting, active, completed, failed] = await Promise.all([
            whatsappQueue.getWaitingCount(),
            whatsappQueue.getActiveCount(),
            whatsappQueue.getCompletedCount(),
            whatsappQueue.getFailedCount()
        ]);
        stats.whatsapp = { waiting, active, completed, failed };
    }

    return stats;
}

module.exports = {
    initializeQueue,
    queueSms,
    queueWhatsApp,
    getQueueStats
};
