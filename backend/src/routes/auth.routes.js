const express = require('express');
const router = express.Router();
const { register, login, refresh, logout } = require('../controllers/authController');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');
const { registerSchema, loginSchema } = require('../utils/validators');

// POST /api/v1/auth/register
router.post('/register',
    authLimiter,
    validate(registerSchema),
    register
);

// POST /api/v1/auth/login
router.post('/login',
    authLimiter,
    validate(loginSchema),
    login
);

// POST /api/v1/auth/refresh
router.post('/refresh', authenticate, refresh);

// POST /api/v1/auth/logout
router.post('/logout', authenticate, logout);

module.exports = router;
