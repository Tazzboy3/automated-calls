const database = require('./database');
const redis = require('./redis');
const sms = require('./sms');

module.exports = {
    ...database,
    ...redis,
    ...sms
};
