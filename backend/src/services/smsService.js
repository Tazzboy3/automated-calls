const plivo = require('plivo');
const logger = require('../utils/logger');
const { smsConfig } = require('../config/sms');

/**
 * SMS Service - handles sending SMS via Plivo (primary) or TextBelt (fallback)
 */
class SmsService {
    constructor() {
        // Initialize Plivo client if configured
        if (smsConfig.plivo.enabled) {
            this.plivoClient = new plivo.Client(
                smsConfig.plivo.authId,
                smsConfig.plivo.authToken
            );
        }
    }

    /**
     * Send SMS message
     * @param {string} to - Recipient phone number (E.164 format)
     * @param {string} message - Message content
     * @param {object} options - Additional options
     * @returns {Promise<{success: boolean, provider: string, messageId?: string, error?: string}>}
     */
    async sendSms(to, message, options = {}) {
        // Try primary provider (Plivo) first
        if (smsConfig.plivo.enabled && !options.fallbackOnly) {
            try {
                const result = await this.sendViaplivo(to, message);
                if (result.success) {
                    return result;
                }
                logger.warn('Plivo failed, trying fallback:', result.error);
            } catch (error) {
                logger.error('Plivo error:', error);
            }
        }

        // Fallback to TextBelt
        if (smsConfig.textbelt.enabled) {
            return await this.sendViaTextBelt(to, message);
        }

        return {
            success: false,
            provider: 'none',
            error: 'No SMS provider available'
        };
    }

    /**
     * Send via Plivo
     */
    async sendViaplivo(to, message) {
        try {
            const response = await this.plivoClient.messages.create(
                smsConfig.plivo.phoneNumber, // From
                to,                           // To
                message                       // Text
            );

            logger.info('Plivo SMS sent:', { to, messageId: response.messageUuid });

            return {
                success: true,
                provider: 'plivo',
                messageId: response.messageUuid[0]
            };
        } catch (error) {
            return {
                success: false,
                provider: 'plivo',
                error: error.message
            };
        }
    }

    /**
     * Send via TextBelt (free fallback)
     */
    async sendViaTextBelt(to, message) {
        try {
            const response = await fetch(smsConfig.textbelt.apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    phone: to,
                    message: message,
                    key: smsConfig.textbelt.apiKey
                })
            });

            const data = await response.json();

            if (data.success) {
                logger.info('TextBelt SMS sent:', { to, textId: data.textId });
                return {
                    success: true,
                    provider: 'textbelt',
                    messageId: String(data.textId)
                };
            }

            return {
                success: false,
                provider: 'textbelt',
                error: data.error || 'TextBelt failed'
            };
        } catch (error) {
            return {
                success: false,
                provider: 'textbelt',
                error: error.message
            };
        }
    }

    /**
     * Check SMS credits/quota
     */
    async checkCredits() {
        if (!smsConfig.plivo.enabled) {
            return { provider: 'none', credits: 0 };
        }

        try {
            const account = await this.plivoClient.accounts.get();
            return {
                provider: 'plivo',
                credits: parseFloat(account.cashCredits)
            };
        } catch (error) {
            logger.error('Failed to check Plivo credits:', error);
            return { provider: 'plivo', credits: 0, error: error.message };
        }
    }
}

module.exports = new SmsService();
