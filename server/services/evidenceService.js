/* ------------------------------------------------------------------ *
 *  Evidence service — builds the "evidence ribbon"                     *
 * ------------------------------------------------------------------ */
const SensorReading = require('../models/SensorReading');
const Alert         = require('../models/Alert');
const AlertAction   = require('../models/AlertAction');
const Exception     = require('../models/Exception');

/**
 * Build an evidence pack for a given alert.
 * Returns a structured object that the UI can render or export.
 */
async function buildEvidencePack(alertId) {
  const alert = await Alert.findOne({ alertId }).lean();
  if (!alert) return null;

  const from = new Date(new Date(alert.createdAt).getTime() - 60 * 60 * 1000);
  const to   = alert.resolvedAt ? new Date(alert.resolvedAt) : new Date();

  const [tempReadings, doorEvents, powerEvents, actions, exception] = await Promise.all([
    SensorReading.find({ zoneId: alert.zoneId, metric: 'temperature', timestamp: { $gte: from, $lte: to } }).sort({ timestamp: 1 }).lean(),
    SensorReading.find({ zoneId: alert.zoneId, metric: 'door', timestamp: { $gte: from, $lte: to } }).sort({ timestamp: 1 }).lean(),
    SensorReading.find({ zoneId: alert.zoneId, metric: 'power', timestamp: { $gte: from, $lte: to } }).sort({ timestamp: 1 }).lean(),
    AlertAction.find({ alertId }).sort({ timestamp: 1 }).lean(),
    Exception.findOne({ relatedAlertId: alertId }).lean(),
  ]);

  return {
    alert,
    window: { from, to },
    temperatureGraph: tempReadings.map((r) => ({ t: r.timestamp, v: r.value })),
    doorEvents:  doorEvents.map((r) => ({ t: r.timestamp, v: r.value })),
    powerEvents: powerEvents.map((r) => ({ t: r.timestamp, v: r.value })),
    operatorActions: actions,
    impactedLotIds: exception?.impactedLotIds || [],
    exceptionId: exception?.exceptionId || null,
  };
}

module.exports = { buildEvidencePack };
