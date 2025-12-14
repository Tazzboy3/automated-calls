module.exports = {
    // Message channels
    CHANNELS: {
        SMS: 'sms',
        WHATSAPP: 'whatsapp',
        BOTH: 'both'
    },

    // Message statuses
    MESSAGE_STATUS: {
        PENDING: 'pending',
        SENT: 'sent',
        DELIVERED: 'delivered',
        FAILED: 'failed',
        READ: 'read'
    },

    // SMS providers
    SMS_PROVIDERS: {
        PLIVO: 'plivo',
        TEXTBELT: 'textbelt'
    },

    // Rate limits (in milliseconds)
    RATE_LIMITS: {
        SAME_NUMBER_COOLDOWN: 3600000, // 1 hour
        WHATSAPP_COOLDOWN: 86400000    // 24 hours
    },

    // Default templates
    DEFAULT_SMS_TEMPLATE: `Hi{{caller_name}}! Thanks for calling {{business_name}}. We missed your call but we value your time! We'll get back to you ASAP. Reply STOP to opt out.`,

    DEFAULT_WHATSAPP_TEMPLATE: `Hello {{caller_name}},

Thank you for calling {{business_name}}! We noticed we missed your call at {{time}}.

Your call is important to us, and we'll get back to you as soon as possible.

Reply to this message if you need immediate assistance.`,

    // Pagination
    DEFAULT_PAGE_SIZE: 20,
    MAX_PAGE_SIZE: 100
};
