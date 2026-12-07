'use strict';

const mongoose = require('mongoose');
const env = require('./config/env');
const logger = require('./utils/logger');
const app = require('./app');

async function start() {
  try {
    await mongoose.connect(env.MONGODB_URI, { dbName: env.MONGODB_DB_NAME });
    logger.info('MongoDB connected');

    const server = app.listen(env.PORT, () => {
      logger.info(`NoteIQ API listening on port ${env.PORT}`, { env: env.NODE_ENV });
    });

    const shutdown = (signal) => {
      logger.info('Shutting down', { signal });
      server.close(async () => {
        await mongoose.disconnect().catch(() => {});
        process.exit(0);
      });
      setTimeout(() => process.exit(0), 10000).unref();
    };

    process.once('SIGTERM', () => shutdown('SIGTERM'));
    process.once('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server', { error: error?.message });
    process.exit(1);
  }
}

start();
