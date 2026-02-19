/* ------------------------------------------------------------------ *
 *  Audit service                                                       *
 * ------------------------------------------------------------------ */
const AuditEvent = require('../models/AuditEvent');

async function log({ actorId, actorName, entityType, entityId, action, before, after, reasonCode }) {
  return AuditEvent.create({ actorId, actorName, entityType, entityId, action, before, after, reasonCode });
}

async function getByEntity(entityType, entityId, limit = 100) {
  return AuditEvent.find({ entityType, entityId }).sort({ timestamp: -1 }).limit(limit).lean();
}

async function getByActor(actorId, limit = 100) {
  return AuditEvent.find({ actorId }).sort({ timestamp: -1 }).limit(limit).lean();
}

module.exports = { log, getByEntity, getByActor };
