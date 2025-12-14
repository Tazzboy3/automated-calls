const Queue = require('bull');

const redisConfig = process.env.REDIS_URL || 'redis://localhost:6379';

// Parse Redis URL for Bull
const getRedisConfig = () => {
    if (redisConfig.startsWith('redis://')) {
        return redisConfig;
    }
    return {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT) || 6379,
        password: process.env.REDIS_PASSWORD
    };
};

const queueOptions = {
    redis: getRedisConfig(),
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 2000
        },
        removeOnComplete: 100,
        removeOnFail: 50
    }
};

module.exports = { queueOptions, getRedisConfig };
