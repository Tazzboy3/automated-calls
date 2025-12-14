require('dotenv').config();
const app = require('./src/app');
const logger = require('./src/utils/logger');
const { initializeQueue } = require('./src/services/queueService');

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    // Initialize message queue
    await initializeQueue();
    logger.info('Message queue initialized');

    // Start Express server
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
