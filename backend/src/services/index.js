const smsService = require('./smsService');
const whatsappService = require('./whatsappService');
const queueService = require('./queueService');
const templateService = require('./templateService');

module.exports = {
    smsService,
    whatsappService,
    ...queueService,
    templateService
};
