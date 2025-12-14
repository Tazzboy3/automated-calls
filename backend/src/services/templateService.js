const { DEFAULT_SMS_TEMPLATE, DEFAULT_WHATSAPP_TEMPLATE } = require('../utils/constants');

/**
 * Template Service - handles message template processing
 */
class TemplateService {
    /**
     * Replace template variables with actual values
     * @param {string} template - Template with {{variable}} placeholders
     * @param {object} variables - Key-value pairs for replacement
     * @returns {string} Processed message
     */
    processTemplate(template, variables = {}) {
        let result = template;

        // Replace all {{variable}} patterns
        Object.entries(variables).forEach(([key, value]) => {
            const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
            result = result.replace(regex, value || '');
        });

        // Clean up any remaining unreplaced variables
        result = result.replace(/\{\{[^}]+\}\}/g, '');

        // Clean up extra whitespace
        result = result.replace(/\s+/g, ' ').trim();

        return result;
    }

    /**
     * Get default SMS template
     */
    getDefaultSmsTemplate() {
        return DEFAULT_SMS_TEMPLATE;
    }

    /**
     * Get default WhatsApp template
     */
    getDefaultWhatsAppTemplate() {
        return DEFAULT_WHATSAPP_TEMPLATE;
    }

    /**
     * Extract variables from a template
     * @param {string} template - Template string
     * @returns {string[]} Array of variable names
     */
    extractVariables(template) {
        const regex = /\{\{(\w+)\}\}/g;
        const variables = [];
        let match;

        while ((match = regex.exec(template)) !== null) {
            if (!variables.includes(match[1])) {
                variables.push(match[1]);
            }
        }

        return variables;
    }

    /**
     * Build variables for missed call response
     * @param {object} data - Call and user data
     * @returns {object} Template variables
     */
    buildMissedCallVariables(data) {
        const { callerName, callerNumber, businessName, callTime } = data;

        // Format caller name
        const formattedCallerName = callerName
            ? ` ${callerName}`
            : '';

        // Format time
        const formattedTime = callTime
            ? new Date(callTime).toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            })
            : 'recently';

        return {
            caller_name: formattedCallerName,
            caller_number: callerNumber,
            business_name: businessName || 'our business',
            time: formattedTime,
            date: callTime ? new Date(callTime).toLocaleDateString() : new Date().toLocaleDateString()
        };
    }

    /**
     * Generate missed call response message
     */
    generateMissedCallMessage(template, data) {
        const variables = this.buildMissedCallVariables(data);
        return this.processTemplate(template, variables);
    }
}

module.exports = new TemplateService();
