/* ------------------------------------------------------------------ *
 *  Telemetry Ingestion service                                         *
 * ------------------------------------------------------------------ */
const SensorReading = require('../models/SensorReading');
const Device        = require('../models/Device');
const ColdRoomZone  = require('../models/ColdRoomZone');
const logger        = require('../utils/logger');

/**
 * Ingest a batch of readings from a gateway.
 * @param {Array} readings — [{ deviceId, metric, value, timestamp }]
 * @param {string} hubId
 * @returns {Object} { inserted, errors }
 */
async function ingestBatch(hubId, readings) {
  const docs   = [];
  const errors = [];

  for (const r of readings) {
    try {
      // Resolve device
      const device = await Device.findOne({ deviceId: r.deviceId, hubId });
      if (!device) { errors.push({ deviceId: r.deviceId, reason: 'unknown device' }); continue; }

      docs.push({
        hubId,
        zoneId:   device.zoneId || hubId,
        deviceId: r.deviceId,
        metric:   r.metric,
        value:    r.value,
        unit:     unitFor(r.metric),
        timestamp: r.timestamp ? new Date(r.timestamp) : new Date(),
      });

      // Touch device lastSeenAt
      device.lastSeenAt = new Date();
      await device.save();

      // Live snapshot update on zone
      if (device.zoneId) {
        const update = {};
        if (r.metric === 'temperature') update.currentTemp     = r.value;
        if (r.metric === 'humidity')    update.currentHumidity = r.value;
        if (r.metric === 'door')        update.doorOpen        = !!r.value;
        if (r.metric === 'power')       update.powerOn         = !!r.value;
        if (Object.keys(update).length) {
          await ColdRoomZone.findOneAndUpdate({ zoneId: device.zoneId }, { $set: update });
        }
      }
    } catch (err) {
      errors.push({ deviceId: r.deviceId, reason: err.message });
    }
  }

  // Bulk insert
  let inserted = 0;
  if (docs.length) {
    const result = await SensorReading.insertMany(docs, { ordered: false });
    inserted = result.length;
  }

  logger.info(`Telemetry ingested for hub ${hubId}: ${inserted} ok, ${errors.length} errors`);
  return { inserted, errors };
}

function unitFor(metric) {
  const map = { temperature: '°C', humidity: '%', door: 'bool', power: 'bool' };
  return map[metric] || '';
}

/* ── Query helpers ────────────────────────────────────────────────── */

async function getReadings(zoneId, metric, from, to, limit = 500) {
  const query = { zoneId, timestamp: { $gte: new Date(from), $lte: new Date(to) } };
  if (metric) query.metric = metric;
  return SensorReading.find(query).sort({ timestamp: 1 }).limit(limit).lean();
}

async function getLatestPerZone(hubId) {
  return ColdRoomZone.find({ hubId }).lean();
}

module.exports = { ingestBatch, getReadings, getLatestPerZone };
