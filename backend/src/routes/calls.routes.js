const express = require('express');
const router = express.Router();
const { reportMissedCall, getMissedCalls } = require('../controllers/callController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { missedCallLimiter } = require('../middleware/rateLimit');
const { missedCallSchema, paginationSchema } = require('../utils/validators');

// POST /api/v1/calls/missed - Report a missed call
router.post('/missed',
    authenticate,
    missedCallLimiter,
    validate(missedCallSchema),
    reportMissedCall
);

// GET /api/v1/calls/missed - Get missed call history
router.get('/missed',
    authenticate,
    validate(paginationSchema, 'query'),
    getMissedCalls
);

module.exports = router;
