// SMS Provider Configurations

const smsConfig = {
    // Primary provider - Plivo
    plivo: {
        authId: process.env.PLIVO_AUTH_ID,
        authToken: process.env.PLIVO_AUTH_TOKEN,
        phoneNumber: process.env.PLIVO_PHONE_NUMBER,
        enabled: !!(process.env.PLIVO_AUTH_ID && process.env.PLIVO_AUTH_TOKEN)
    },

    // Fallback provider - TextBelt (free tier)
    textbelt: {
        apiKey: process.env.TEXTBELT_API_KEY || 'textbelt',
        apiUrl: 'https://textbelt.com/text',
        enabled: true // Always available as fallback
    },

    // Default settings
    defaults: {
        maxRetries: 3,
        retryDelayMs: 5000,
        rateLimitPerNumber: 1, // Max 1 SMS per number per hour
        rateLimitWindowMs: 3600000 // 1 hour
    }
};

// WhatsApp Configuration
const whatsappConfig = {
    apiUrl: process.env.WHATSAPP_API_URL || 'https://waba.360dialog.io/v1',
    apiKey: process.env.WHATSAPP_API_KEY,
    phoneId: process.env.WHATSAPP_PHONE_ID,
    enabled: !!(process.env.WHATSAPP_API_KEY && process.env.WHATSAPP_PHONE_ID)
};

module.exports = { smsConfig, whatsappConfig };
