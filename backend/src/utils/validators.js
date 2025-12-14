const Joi = require('joi');

// Common validation patterns
const phonePattern = /^\+[1-9]\d{1,14}$/;

// Registration schema
const registerSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(100).required(),
    phone_number: Joi.string().pattern(phonePattern).required()
        .messages({ 'string.pattern.base': 'Phone number must be in E.164 format (e.g., +1234567890)' }),
    business_name: Joi.string().max(255).optional()
});

// Login schema
const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
});

// Missed call schema
const missedCallSchema = Joi.object({
    caller_number: Joi.string().pattern(phonePattern).required()
        .messages({ 'string.pattern.base': 'Caller number must be in E.164 format' }),
    caller_name: Joi.string().max(255).optional().allow('', null),
    call_time: Joi.string().isoDate().required(),
    device_id: Joi.string().max(100).optional()
});

// Template schema
const templateSchema = Joi.object({
    name: Joi.string().max(100).required(),
    content: Joi.string().max(500).required(),
    channel: Joi.string().valid('sms', 'whatsapp', 'both').default('sms'),
    is_default: Joi.boolean().default(false)
});

// Update user schema
const updateUserSchema = Joi.object({
    business_name: Joi.string().max(255).optional(),
    auto_reply_enabled: Joi.boolean().optional(),
    phone_number: Joi.string().pattern(phonePattern).optional()
});

// Block number schema
const blockNumberSchema = Joi.object({
    phone_number: Joi.string().pattern(phonePattern).required(),
    reason: Joi.string().max(255).optional()
});

// Pagination schema
const paginationSchema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    from_date: Joi.string().isoDate().optional(),
    to_date: Joi.string().isoDate().optional()
});

module.exports = {
    registerSchema,
    loginSchema,
    missedCallSchema,
    templateSchema,
    updateUserSchema,
    blockNumberSchema,
    paginationSchema
};
