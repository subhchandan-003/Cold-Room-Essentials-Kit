/* ------------------------------------------------------------------ *
 *  Cold Room Zone model                                                *
 * ------------------------------------------------------------------ */
const mongoose = require('mongoose');
const { Schema } = mongoose;

const coldRoomZoneSchema = new Schema({
  zoneId:    { type: String, required: true, unique: true, index: true },
  hubId:     { type: String, required: true, index: true },
  name:      { type: String, required: true },            // e.g. "Zone A – Rack 1"
  capacity:  { type: Number, default: 0 },                // crates / kg capacity
  usedCapacity: { type: Number, default: 0 },
  zoneQr:    { type: String },                            // QR code payload

  /* Target ranges (override global defaults) */
  targetTempMin:  { type: Number, default: 0 },           // °C
  targetTempMax:  { type: Number, default: 4 },           // °C
  targetHumidityMin: { type: Number, default: 85 },       // %
  targetHumidityMax: { type: Number, default: 95 },       // %

  /* Current snapshot (updated by telemetry pipeline) */
  currentTemp:     Number,
  currentHumidity: Number,
  doorOpen:        { type: Boolean, default: false },
  powerOn:         { type: Boolean, default: true },

  /* Health status pill */
  healthStatus: { type: String, enum: ['normal', 'watch', 'critical'], default: 'normal' },
}, { timestamps: true });

coldRoomZoneSchema.index({ hubId: 1, name: 1 });

module.exports = mongoose.model('ColdRoomZone', coldRoomZoneSchema);
