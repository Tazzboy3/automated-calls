const logger = require('../utils/logger');
const { whatsappConfig } = require('../config/sms');

/**
 * WhatsApp Service - handles sending WhatsApp messages via 360dialog or similar
 */
class WhatsAppService {
    constructor() {
        this.apiUrl = whatsappConfig.apiUrl;
        this.apiKey = whatsappConfig.apiKey;
        this.phoneId = whatsappConfig.phoneId;
        this.enabled = whatsappConfig.enabled;
    }

    /**
     * Send WhatsApp template message
     * @param {string} to - Recipient phone number (E.164 format, without +)
     * @param {string} templateName - Pre-approved template name
     * @param {object} variables - Template variables
     * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
     */
    async sendTemplate(to, templateName, variables = {}) {
        if (!this.enabled) {
            return { success: false, error: 'WhatsApp not configured' };
        }

        try {
            // Format phone number (remove + for WhatsApp API)
            const formattedTo = to.replace('+', '');

            const payload = {
                messaging_product: 'whatsapp',
                to: formattedTo,
                type: 'template',
                template: {
                    name: templateName,
                    language: { code: 'en_US' },
                    components: this.buildTemplateComponents(variables)
                }
            };

            const response = await fetch(`${this.apiUrl}/messages`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'D360-API-KEY': this.apiKey
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (response.ok && data.messages?.[0]?.id) {
                logger.info('WhatsApp message sent:', { to, messageId: data.messages[0].id });
                return {
                    success: true,
                    messageId: data.messages[0].id
                };
            }

            return {
                success: false,
                error: data.error?.message || 'WhatsApp API error'
            };
        } catch (error) {
            logger.error('WhatsApp send error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send text message (for replies within 24-hour window)
     */
    async sendTextMessage(to, text) {
        if (!this.enabled) {
            return { success: false, error: 'WhatsApp not configured' };
        }

        try {
            const formattedTo = to.replace('+', '');

            const payload = {
                messaging_product: 'whatsapp',
                to: formattedTo,
                type: 'text',
                text: { body: text }
            };

            const response = await fetch(`${this.apiUrl}/messages`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'D360-API-KEY': this.apiKey
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (response.ok && data.messages?.[0]?.id) {
                return { success: true, messageId: data.messages[0].id };
            }

            return { success: false, error: data.error?.message || 'WhatsApp API error' };
        } catch (error) {
            logger.error('WhatsApp text message error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Build template components from variables
     */
    buildTemplateComponents(variables) {
        const components = [];
        const parameters = [];

        // Convert variables object to parameters array
        Object.entries(variables).forEach(([key, value]) => {
            parameters.push({ type: 'text', text: String(value) });
        });

        if (parameters.length > 0) {
            components.push({
                type: 'body',
                parameters
            });
        }

        return components;
    }

    /**
     * Check if WhatsApp is available
     */
    isAvailable() {
        return this.enabled;
    }
}

module.exports = new WhatsAppService();
