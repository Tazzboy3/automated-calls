const rateLimit = require('express-rate-limit');

// General API rate limiter
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100,
    message: { error: 'Too many requests, please try again later.' },
    standardHeaders: true,
    legacyHeaders: false
});

// Stricter limiter for auth endpoints
const authLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10,
    message: { error: 'Too many login attempts, please try again later.' }
});

// Limiter for missed call reports (prevent duplicate calls)
const missedCallLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5,
    message: { error: 'Too many requests, possible duplicate call.' },
    keyGenerator: (req) => {
        // Rate limit by user + caller number combo
        const userId = req.user?.id || 'anonymous';
        const callerNumber = req.body?.caller_number || 'unknown';
        return `${userId}:${callerNumber}`;
    }
});

module.exports = { apiLimiter, authLimiter, missedCallLimiter };
