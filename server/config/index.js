/* ------------------------------------------------------------------ *
 *  Cold Room Essentials Kit — central configuration                    *
 * ------------------------------------------------------------------ */
require('dotenv').config();

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,

  /* MongoDB */
  mongo: {
    uri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cold_room_essentials',
  },

  /* Redis */
  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
  },

  /* JWT */
  jwt: {
    secret: process.env.JWT_SECRET || 'change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  /* Rule thresholds (defaults — overridden per-zone in DB) */
  rules: {
    tempExcursionThreshold: parseFloat(process.env.TEMP_EXCURSION_THRESHOLD_C) || 8,
    tempExcursionWindow:    parseInt(process.env.TEMP_EXCURSION_WINDOW_MIN, 10) || 10,
    doorOpenMax:            parseInt(process.env.DOOR_OPEN_MAX_SEC, 10) || 120,
    sensorSilentWindow:     parseInt(process.env.SENSOR_SILENT_WINDOW_MIN, 10) || 15,
    driftRate:              parseFloat(process.env.DRIFT_RATE_C_PER_HOUR) || 1.5,
  },

  /* Escalation timers (minutes) */
  escalation: {
    l1: parseInt(process.env.ESCALATION_L1_MIN, 10) || 10,
    l2: parseInt(process.env.ESCALATION_L2_MIN, 10) || 20,
    l3: parseInt(process.env.ESCALATION_L3_MIN, 10) || 45,
  },
};
