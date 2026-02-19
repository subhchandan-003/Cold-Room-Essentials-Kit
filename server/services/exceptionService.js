/* ------------------------------------------------------------------ *
 *  Exception Ticket service                                            *
 * ------------------------------------------------------------------ */
const { v4: uuidv4 } = require('uuid');
const config      = require('../config');
const Exception   = require('../models/Exception');
const Alert       = require('../models/Alert');
const AuditEvent  = require('../models/AuditEvent');
const SensorReading = require('../models/SensorReading');
const AlertAction   = require('../models/AlertAction');
const logger      = require('../utils/logger');

/**
 * Create an exception ticket linked to an alert.
 * Automatically computes impacted lots placeholder and evidence bundle.
 */
async function createFromAlert(alertId) {
  const alert = await Alert.findOne({ alertId });
  if (!alert) return null;

  const existing = await Exception.findOne({ relatedAlertId: alertId });
  if (existing) return existing;

  // Gather evidence window — 1 hour before alert to now
  const from = new Date(new Date(alert.createdAt).getTime() - 60 * 60 * 1000);
  const to   = new Date();

  const doorEvents  = await SensorReading.find({ zoneId: alert.zoneId, metric: 'door',  timestamp: { $gte: from, $lte: to } }).lean();
  const powerEvents = await SensorReading.find({ zoneId: alert.zoneId, metric: 'power', timestamp: { $gte: from, $lte: to } }).lean();
  const actions     = await AlertAction.find({ alertId }).lean();

  const exception = await Exception.create({
    exceptionId: `EXC-${uuidv4().slice(0, 8)}`,
    hubId: alert.hubId,
    relatedAlertId: alertId,
    relatedZoneId: alert.zoneId,
    impactedLotIds: [],  // Populated when HubOps supplies lot data
    description: `${alert.type} alert on zone ${alert.zoneId}`,
    sla: config.escalation.l3,
    slaDeadline: new Date(Date.now() + config.escalation.l3 * 60 * 1000),
    evidenceRef: {
      doorEvents:     doorEvents.map((e) => ({ value: e.value, timestamp: e.timestamp })),
      powerEvents:    powerEvents.map((e) => ({ value: e.value, timestamp: e.timestamp })),
      operatorActions: actions.map((a) => ({ actionType: a.actionType, notes: a.notes, timestamp: a.timestamp })),
    },
  });

  logger.info(`Exception ticket created: ${exception.exceptionId} for alert ${alertId}`);
  return exception;
}

async function resolveException(exceptionId, resolvedBy) {
  const ex = await Exception.findOne({ exceptionId });
  if (!ex) throw Object.assign(new Error('Exception not found'), { statusCode: 404 });
  ex.status = 'resolved';
  ex.resolvedAt = new Date();
  await ex.save();

  await AuditEvent.create({
    actorId: resolvedBy, entityType: 'Exception', entityId: exceptionId,
    action: 'resolved',
  });
  return ex;
}

async function getExceptionsByHub(hubId, { status, limit = 50 } = {}) {
  const q = { hubId };
  if (status) q.status = status;
  return Exception.find(q).sort({ createdAt: -1 }).limit(limit).lean();
}

async function getExceptionDetail(exceptionId) {
  return Exception.findOne({ exceptionId }).lean();
}

module.exports = { createFromAlert, resolveException, getExceptionsByHub, getExceptionDetail };
