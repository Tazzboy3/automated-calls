const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const callsRoutes = require('./calls.routes');
const messagesRoutes = require('./messages.routes');
const templatesRoutes = require('./templates.routes');
const usersRoutes = require('./users.routes');
const clientsRoutes = require('./clients.routes');

// Mount routes
router.use('/auth', authRoutes);
router.use('/calls', callsRoutes);
router.use('/messages', messagesRoutes);
router.use('/templates', templatesRoutes);
router.use('/users', usersRoutes);
router.use('/clients', clientsRoutes);

module.exports = router;
