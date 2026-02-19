/* ------------------------------------------------------------------ *
 *  Redis client (ioredis)                                              *
 * ------------------------------------------------------------------ */
const Redis  = require('ioredis');
const config = require('./index');
const logger = require('../utils/logger');

let client = null;

function getRedis() {
  if (client) return client;
  client = new Redis({
    host: config.redis.host,
    port: config.redis.port,
    maxRetriesPerRequest: null,   // bull requirement
    retryStrategy: (times) => Math.min(times * 200, 5000),
  });
  client.on('connect', () => logger.info('Redis connected'));
  client.on('error', (err) => logger.warn('Redis error', err.message));
  return client;
}

module.exports = getRedis;
