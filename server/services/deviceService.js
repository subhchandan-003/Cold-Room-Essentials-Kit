/* ------------------------------------------------------------------ *
 *  Device Registry service                                             *
 * ------------------------------------------------------------------ */
const { v4: uuidv4 } = require('uuid');
const Device           = require('../models/Device');
const Hub              = require('../models/Hub');
const ColdRoomZone     = require('../models/ColdRoomZone');
const CommissioningLog = require('../models/CommissioningLog');
const AuditEvent       = require('../models/AuditEvent');
const logger           = require('../utils/logger');

/* ── Hub kit creation ──────────────────────────────────────────────── */

async function createHubKit({ hubId, zones, technicianId, technicianName }) {
  // Create zones
  const zoneIds = [];
  for (const z of zones) {
    const zone = await ColdRoomZone.create({
      zoneId: `${hubId}-Z${z.index}`,
      hubId,
      name: z.name,
      capacity: z.capacity || 0,
      targetTempMin: z.targetTempMin ?? 0,
      targetTempMax: z.targetTempMax ?? 4,
      zoneQr: uuidv4(),
    });
    zoneIds.push(zone.zoneId);
  }

  // Update hub with zone refs
  await Hub.findOneAndUpdate(
    { hubId },
    { $set: { coldRoomZones: zoneIds, iotStatus: 'commissioning' } },
  );

  // Create commissioning log
  const log = await CommissioningLog.create({
    hubId,
    technicianId,
    technicianName,
    status: 'started',
  });

  return { zoneIds, commissioningLogId: log._id };
}

/* ── Register a single device ──────────────────────────────────────── */

async function registerDevice({ hubId, zoneId, type, serial, firmwareVersion }) {
  const deviceId = `${hubId}-${type}-${uuidv4().slice(0, 8)}`;
  const token    = uuidv4();

  const device = await Device.create({
    deviceId, hubId, zoneId, type, serial, firmwareVersion, token,
  });

  await AuditEvent.create({
    entityType: 'Device', entityId: deviceId,
    action: 'created', after: { hubId, zoneId, type, serial },
  });

  logger.info(`Device registered: ${deviceId} → hub ${hubId} zone ${zoneId}`);
  return device;
}

/* ── Commissioning steps ───────────────────────────────────────────── */

async function updateCommissioningStep(hubId, step, passed, notes) {
  const log = await CommissioningLog.findOne({ hubId }).sort({ createdAt: -1 });
  if (!log) throw Object.assign(new Error('No commissioning in progress'), { statusCode: 404 });

  if (step === 'sensorsScanned')   log.checklist.sensorsScanned   = passed;
  if (step === 'validationPassed') log.checklist.validationPassed = passed;
  if (step === 'doorTestPassed')   log.checklist.doorTestPassed   = passed;
  if (step === 'powerTestPassed')  log.checklist.powerTestPassed  = passed;

  if (notes) log.notes = (log.notes || '') + `\n[${step}] ${notes}`;
  log.status = step === 'powerTestPassed' && passed ? 'completed' : step;

  if (log.status === 'completed') {
    log.completedAt = new Date();
    await Hub.findOneAndUpdate({ hubId }, { iotStatus: 'live', commissionedAt: new Date() });
  }

  await log.save();
  return log;
}

/* ── Queries ──────────────────────────────────────────────────────── */

async function getDevicesByHub(hubId) {
  return Device.find({ hubId, status: { $ne: 'decommissioned' } }).lean();
}

async function getDeviceHealth(hubId) {
  const devices = await Device.find({ hubId }).lean();
  const now = Date.now();
  return devices.map((d) => ({
    ...d,
    healthy: d.lastSeenAt && (now - new Date(d.lastSeenAt).getTime()) < 15 * 60 * 1000,
  }));
}

module.exports = {
  createHubKit,
  registerDevice,
  updateCommissioningStep,
  getDevicesByHub,
  getDeviceHealth,
};
