/* ------------------------------------------------------------------ *
 *  Audit Event model (immutable log)                                   *
 * ------------------------------------------------------------------ */
const mongoose = require('mongoose');
const { Schema } = mongoose;

const auditEventSchema = new Schema({
  actorId:    { type: Schema.Types.ObjectId, ref: 'User' },
  actorName:  String,
  entityType: { type: String, required: true },  // Hub, Zone, Device, Alert, Exception …
  entityId:   { type: String, required: true },
  action:     { type: String, required: true },  // created, updated, acknowledged, escalated …
  before:     Schema.Types.Mixed,
  after:      Schema.Types.Mixed,
  reasonCode: String,
  timestamp:  { type: Date, default: Date.now },
}, { timestamps: false });

auditEventSchema.index({ entityType: 1, entityId: 1, timestamp: -1 });
auditEventSchema.index({ actorId: 1, timestamp: -1 });

module.exports = mongoose.model('AuditEvent', auditEventSchema);
