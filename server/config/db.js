/* ------------------------------------------------------------------ *
 *  MongoDB connection (Mongoose)                                       *
 * ------------------------------------------------------------------ */
const mongoose = require('mongoose');
const config   = require('./index');
const logger   = require('../utils/logger');

const connectDB = async () => {
  try {
    await mongoose.connect(config.mongo.uri, {
      /* Mongoose 8 defaults are sensible; override only if needed */
      maxPoolSize: 20,
    });
    logger.info(`MongoDB connected → ${config.mongo.uri}`);
  } catch (err) {
    logger.error('MongoDB connection error', err);
    process.exit(1);
  }
};

module.exports = connectDB;
