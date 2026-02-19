/* ------------------------------------------------------------------ *
 *  Rules & Alerting service                                            *
 * ------------------------------------------------------------------ */
const { v4: uuidv4 } = require('uuid');
const config        = require('../config');
const Alert         = require('../models/Alert');
const AlertAction   = require('../models/AlertAction');
const SensorReading = require('../models/SensorReading');
const ColdRoomZone  = require('../models/ColdRoomZone');
const AuditEvent    = require('../models/AuditEvent');
const logger        = require('../utils/logger');

/* ====================================================================
 *  Core evaluation — called by the background worker after each
 *  telemetry batch.
 * ==================================================================== */

async function evaluateRulesForHub(hubId) {
  const zones = await ColdRoomZone.find({ hubId }).lean();
  const results = [];

  for (const zone of zones) {
    const alerts = await evaluateZone(zone);
    results.push({ zoneId: zone.zoneId, alerts });
  }

  return results;
}

async function evaluateZone(zone) {
  const fired = [];
  const now   = new Date();

  /* ── 1. Temperature excursion ──────────────────────────────────── */
  const tempWindow = config.rules.tempExcursionWindow;
  const tempFrom   = new Date(now - tempWindow * 60 * 1000);
  const tempReadings = await SensorReading.find({
    zoneId: zone.zoneId, metric: 'temperature',
    timestamp: { $gte: tempFrom },
  }).sort({ timestamp: 1 }).lean();

  if (tempReadings.length >= 2) {
    const allAbove = tempReadings.every((r) => r.value > (zone.targetTempMax || config.rules.tempExcursionThreshold));
    if (allAbove) {
      const latest = tempReadings[tempReadings.length - 1].value;
      const alert = await upsertAlert({
        hubId: zone.hubId, zoneId: zone.zoneId,
        type: 'temp_excursion', severity: 'critical',
        threshold: zone.targetTempMax || config.rules.tempExcursionThreshold,
        window: tempWindow, currentValue: latest,
      });
      if (alert) fired.push(alert);
    }
  }

  /* ── 2. Slow drift ────────────────────────────────────────────── */
  if (tempReadings.length >= 4) {
    const diffs = [];
    for (let i = 1; i < tempReadings.length; i++) {
      const dt = (new Date(tempReadings[i].timestamp) - new Date(tempReadings[i - 1].timestamp)) / 3600000; // hours
      if (dt > 0) diffs.push((tempReadings[i].value - tempReadings[i - 1].value) / dt);
    }
    const avgRate = diffs.reduce((a, b) => a + b, 0) / diffs.length;
    if (avgRate > config.rules.driftRate) {
      const alert = await upsertAlert({
        hubId: zone.hubId, zoneId: zone.zoneId,
        type: 'slow_drift', severity: 'warning',
        threshold: config.rules.driftRate, window: tempWindow,
        currentValue: Math.round(avgRate * 100) / 100,
      });
      if (alert) fired.push(alert);
    }
  }

  /* ── 3. Door open too long ─────────────────────────────────────── */
  const doorReadings = await SensorReading.find({
    zoneId: zone.zoneId, metric: 'door',
    timestamp: { $gte: new Date(now - 10 * 60 * 1000) },
  }).sort({ timestamp: 1 }).lean();

  if (doorReadings.length >= 2) {
    // Find longest contiguous "open" span
    let openStart = null;
    let maxOpenSec = 0;
    for (const r of doorReadings) {
      if (r.value === true || r.value === 1) {
        if (!openStart) openStart = new Date(r.timestamp);
      } else {
        if (openStart) {
          const spanSec = (new Date(r.timestamp) - openStart) / 1000;
          if (spanSec > maxOpenSec) maxOpenSec = spanSec;
          openStart = null;
        }
      }
    }
    // If still open
    if (openStart) {
      const spanSec = (now - openStart) / 1000;
      if (spanSec > maxOpenSec) maxOpenSec = spanSec;
    }
    if (maxOpenSec > config.rules.doorOpenMax) {
      const alert = await upsertAlert({
        hubId: zone.hubId, zoneId: zone.zoneId,
        type: 'door_open', severity: 'warning',
        threshold: config.rules.doorOpenMax, window: 10,
        currentValue: Math.round(maxOpenSec),
      });
      if (alert) fired.push(alert);
    }
  }

  /* ── 4. Power loss ─────────────────────────────────────────────── */
  const powerReadings = await SensorReading.find({
    zoneId: zone.zoneId, metric: 'power',
    timestamp: { $gte: new Date(now - 5 * 60 * 1000) },
  }).sort({ timestamp: -1 }).lean();

  if (powerReadings.length && (powerReadings[0].value === false || powerReadings[0].value === 0)) {
    const alert = await upsertAlert({
      hubId: zone.hubId, zoneId: zone.zoneId,
      type: 'power_loss', severity: 'critical',
      threshold: 'mains absent', window: 5,
      currentValue: 'off',
    });
    if (alert) fired.push(alert);
  }

  /* ── 5. Sensor silent ──────────────────────────────────────────── */
  const silentFrom = new Date(now - config.rules.sensorSilentWindow * 60 * 1000);
  const recentCount = await SensorReading.countDocuments({
    zoneId: zone.zoneId, timestamp: { $gte: silentFrom },
  });
  if (recentCount === 0) {
    const alert = await upsertAlert({
      hubId: zone.hubId, zoneId: zone.zoneId,
      type: 'sensor_silent', severity: 'warning',
      threshold: config.rules.sensorSilentWindow, window: config.rules.sensorSilentWindow,
      currentValue: 0,
    });
    if (alert) fired.push(alert);
  }

  /* ── Update zone health status ─────────────────────────────────── */
  const hasCritical = fired.some((a) => a.severity === 'critical');
  const hasWarning  = fired.some((a) => a.severity === 'warning');
  const health = hasCritical ? 'critical' : hasWarning ? 'watch' : 'normal';
  await ColdRoomZone.findOneAndUpdate({ zoneId: zone.zoneId }, { healthStatus: health });

  return fired;
}

/* ====================================================================
 *  Upsert alert — avoids duplicating an already-open alert of the
 *  same type on the same zone.
 * ==================================================================== */

async function upsertAlert({ hubId, zoneId, type, severity, threshold, window: win, currentValue }) {
  const existing = await Alert.findOne({ zoneId, type, status: { $in: ['open', 'acknowledged'] } });
  if (existing) {
    // Update current value
    existing.currentValue = currentValue;
    existing.lastNotifiedAt = new Date();
    await existing.save();
    return null; // not a new alert
  }

  const alert = await Alert.create({
    alertId: `ALR-${uuidv4().slice(0, 8)}`,
    hubId, zoneId, type, severity,
    threshold, window: win, currentValue,
    slaDeadline: new Date(Date.now() + config.escalation.l1 * 60 * 1000),
    lastNotifiedAt: new Date(),
  });

  logger.warn(`ALERT created: ${alert.alertId} [${type}] zone ${zoneId}`);
  return alert;
}

/* ====================================================================
 *  Acknowledgement & resolution                                      *
 * ==================================================================== */

async function acknowledgeAlert(alertId, actorId, actorName, actionType, notes) {
  const alert = await Alert.findOne({ alertId });
  if (!alert) throw Object.assign(new Error('Alert not found'), { statusCode: 404 });
  if (alert.status === 'resolved') throw Object.assign(new Error('Alert already resolved'), { statusCode: 400 });

  alert.status = 'acknowledged';
  alert.acknowledgedAt = new Date();
  alert.acknowledgedBy = actorId;
  alert.slaDeadline = new Date(Date.now() + config.escalation.l2 * 60 * 1000);
  await alert.save();

  await AlertAction.create({ alertId, actorId, actorName, actionType, notes });
  await AuditEvent.create({
    actorId, actorName, entityType: 'Alert', entityId: alertId,
    action: 'acknowledged', after: { actionType, notes },
  });

  return alert;
}

async function resolveAlert(alertId, actorId, actorName, notes) {
  const alert = await Alert.findOne({ alertId });
  if (!alert) throw Object.assign(new Error('Alert not found'), { statusCode: 404 });

  alert.status = 'resolved';
  alert.resolvedAt = new Date();
  alert.resolvedBy = actorId;
  await alert.save();

  await AlertAction.create({ alertId, actorId, actorName, actionType: 'resolved', notes });
  await AuditEvent.create({
    actorId, actorName, entityType: 'Alert', entityId: alertId,
    action: 'resolved', after: { notes },
  });

  return alert;
}

/* ====================================================================
 *  Auto-resolve alerts whose condition has cleared.                    *
 * ==================================================================== */

async function autoResolveCleared() {
  const openAlerts = await Alert.find({ status: { $in: ['open', 'acknowledged'] } });
  for (const alert of openAlerts) {
    const zone = await ColdRoomZone.findOne({ zoneId: alert.zoneId }).lean();
    if (!zone) continue;

    let cleared = false;
    if (alert.type === 'temp_excursion' && zone.currentTemp != null && zone.currentTemp <= (zone.targetTempMax || config.rules.tempExcursionThreshold)) cleared = true;
    if (alert.type === 'door_open' && !zone.doorOpen) cleared = true;
    if (alert.type === 'power_loss' && zone.powerOn)  cleared = true;

    if (cleared) {
      alert.status = 'auto_resolved';
      alert.resolvedAt = new Date();
      await alert.save();
      await AlertAction.create({ alertId: alert.alertId, actionType: 'resolved', notes: 'Auto-resolved: condition cleared' });
      logger.info(`Alert auto-resolved: ${alert.alertId}`);
    }
  }
}

/* ====================================================================
 *  Queries                                                             *
 * ==================================================================== */

async function getAlertsByHub(hubId, { status, severity, limit = 50 } = {}) {
  const q = { hubId };
  if (status)   q.status   = status;
  if (severity) q.severity = severity;
  return Alert.find(q).sort({ createdAt: -1 }).limit(limit).lean();
}

async function getAlertsByZone(zoneId, opts) {
  return Alert.find({ zoneId, ...(opts?.status && { status: opts.status }) })
    .sort({ createdAt: -1 }).limit(opts?.limit || 50).lean();
}

async function getAlertActions(alertId) {
  return AlertAction.find({ alertId }).sort({ timestamp: 1 }).lean();
}

module.exports = {
  evaluateRulesForHub,
  acknowledgeAlert,
  resolveAlert,
  autoResolveCleared,
  getAlertsByHub,
  getAlertsByZone,
  getAlertActions,
};
