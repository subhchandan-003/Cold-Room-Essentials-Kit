/* ------------------------------------------------------------------ *
 *  Device model (sensors, gateway, power monitor)                      *
 * ------------------------------------------------------------------ */
const mongoose = require('mongoose');
const { Schema } = mongoose;

const deviceSchema = new Schema({
  deviceId:        { type: String, required: true, unique: true, index: true },
  hubId:           { type: String, required: true, index: true },
  zoneId:          { type: String, index: true },          // null for gateway / power monitor
  type:            { type: String, enum: ['temperature', 'humidity', 'door', 'power', 'gateway'], required: true },
  serial:          { type: String },
  firmwareVersion: { type: String },
  status:          { type: String, enum: ['active', 'inactive', 'faulty', 'decommissioned'], default: 'active' },
  lastSeenAt:      { type: Date },
  calibrationInfo: {
    lastCalibratedAt: Date,
    nextCalibrationDue: Date,
    offset: { type: Number, default: 0 },
  },
  token:           { type: String },                      // per-device auth token
}, { timestamps: true });

deviceSchema.index({ hubId: 1, type: 1 });

module.exports = mongoose.model('Device', deviceSchema);
