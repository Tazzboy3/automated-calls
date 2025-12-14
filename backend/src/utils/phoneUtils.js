const { parsePhoneNumber, isValidPhoneNumber } = require('libphonenumber-js');

/**
 * Format phone number to E.164 format
 * @param {string} phoneNumber - Phone number to format
 * @param {string} defaultCountry - Default country code (e.g., 'US')
 * @returns {string|null} Formatted phone number or null if invalid
 */
function formatToE164(phoneNumber, defaultCountry = 'US') {
    try {
        if (!phoneNumber) return null;

        const parsed = parsePhoneNumber(phoneNumber, defaultCountry);
        if (parsed && parsed.isValid()) {
            return parsed.format('E.164');
        }
        return null;
    } catch (error) {
        return null;
    }
}

/**
 * Check if phone number is valid
 * @param {string} phoneNumber - Phone number to validate
 * @param {string} defaultCountry - Default country code
 * @returns {boolean}
 */
function isValidPhone(phoneNumber, defaultCountry = 'US') {
    try {
        return isValidPhoneNumber(phoneNumber, defaultCountry);
    } catch {
        return false;
    }
}

/**
 * Get country code from phone number
 * @param {string} phoneNumber - Phone number
 * @returns {string|null}
 */
function getCountryCode(phoneNumber) {
    try {
        const parsed = parsePhoneNumber(phoneNumber);
        return parsed ? parsed.country : null;
    } catch {
        return null;
    }
}

/**
 * Mask phone number for display (e.g., +1***456****0)
 * @param {string} phoneNumber - Phone number to mask
 * @returns {string}
 */
function maskPhoneNumber(phoneNumber) {
    if (!phoneNumber || phoneNumber.length < 6) return phoneNumber;
    const start = phoneNumber.slice(0, 3);
    const end = phoneNumber.slice(-2);
    const middle = '*'.repeat(phoneNumber.length - 5);
    return `${start}${middle}${end}`;
}

module.exports = {
    formatToE164,
    isValidPhone,
    getCountryCode,
    maskPhoneNumber
};
