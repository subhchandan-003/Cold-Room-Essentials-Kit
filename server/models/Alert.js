/* ------------------------------------------------------------------ *
 *  Alert model                                                         *
 * ------------------------------------------------------------------ */
const mongoose = require('mongoose');
const { Schema } = mongoose;

const alertSchema = new Schema({
  alertId:      { type: String, required: true, unique: true, index: true },
  hubId:        { type: String, required: true, index: true },
  zoneId:       { type: String, required: true, index: true },
  type:         { type: String, enum: ['temp_excursion', 'slow_drift', 'door_open', 'power_loss', 'sensor_silent'], required: true },
  severity:     { type: String, enum: ['info', 'warning', 'critical'], default: 'warning' },
  status:       { type: String, enum: ['open', 'acknowledged', 'resolved', 'auto_resolved', 'escalated'], default: 'open' },

  /* Rule context */
  threshold:    Schema.Types.Mixed,
  window:       Number,                // minutes
  currentValue: Schema.Types.Mixed,

  /* Escalation */
  escalationLevel: { type: Number, default: 1 },
  lastNotifiedAt:  Date,

  /* SLA */
  slaDeadline:  Date,

  /* Timestamps */
  createdAt:    { type: Date, default: Date.now },
  acknowledgedAt: Date,
  resolvedAt:   Date,
  acknowledgedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  resolvedBy:     { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

alertSchema.index({ hubId: 1, status: 1, createdAt: -1 });
alertSchema.index({ zoneId: 1, status: 1 });

module.exports = mongoose.model('Alert', alertSchema);
