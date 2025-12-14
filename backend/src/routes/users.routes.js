const express = require('express');
const router = express.Router();
const {
    getProfile,
    updateProfile,
    getBlockedNumbers,
    blockNumber,
    unblockNumber,
    getStats
} = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { updateUserSchema, blockNumberSchema } = require('../utils/validators');

// GET /api/v1/users/me - Get current user
router.get('/me', authenticate, getProfile);

// PATCH /api/v1/users/me - Update profile
router.patch('/me',
    authenticate,
    validate(updateUserSchema),
    updateProfile
);

// GET /api/v1/users/stats - Get user statistics
router.get('/stats', authenticate, getStats);

// GET /api/v1/users/blocked-numbers - List blocked numbers
router.get('/blocked-numbers', authenticate, getBlockedNumbers);

// POST /api/v1/users/blocked-numbers - Block a number
router.post('/blocked-numbers',
    authenticate,
    validate(blockNumberSchema),
    blockNumber
);

// DELETE /api/v1/users/blocked-numbers/:number - Unblock
router.delete('/blocked-numbers/:number', authenticate, unblockNumber);

module.exports = router;
