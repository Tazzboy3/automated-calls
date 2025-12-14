const express = require('express');
const router = express.Router();
const { getMessages, getMessage, resendMessage } = require('../controllers/messageController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { paginationSchema } = require('../utils/validators');

// GET /api/v1/messages - Get message history
router.get('/',
    authenticate,
    validate(paginationSchema, 'query'),
    getMessages
);

// GET /api/v1/messages/:id - Get single message
router.get('/:id', authenticate, getMessage);

// POST /api/v1/messages/:id/resend - Resend failed message
router.post('/:id/resend', authenticate, resendMessage);

module.exports = router;
