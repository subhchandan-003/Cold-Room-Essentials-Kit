/* ------------------------------------------------------------------ *
 *  Telemetry ingestion routes                                          *
 * ------------------------------------------------------------------ */
const router           = require('express').Router();
const telemetryService = require('../services/telemetryService');
const { deviceAuth }   = require('../middleware/auth');
const { asyncHandler, apiResponse } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * POST /api/telemetry/ingest
 * Body: { readings: [{ deviceId, metric, value, timestamp? }] }
 * Auth: x-device-token header (gateway token)
 */
router.post('/ingest', deviceAuth, asyncHandler(async (req, res) => {
  const { readings } = req.body;
  if (!Array.isArray(readings) || readings.length === 0) {
    return apiResponse(res, 400, null, 'readings array required');
  }
  const result = await telemetryService.ingestBatch(req.device.hubId, readings);

  // Push job to rules worker queue (best-effort)
  try {
    const Queue    = require('bull');
    const getRedis = require('../config/redis');
    const redis    = getRedis();
    const rulesQ   = new Queue('rules-evaluation', { createClient: () => redis });
    await rulesQ.add({ hubId: req.device.hubId }, { removeOnComplete: true });
  } catch (err) {
    logger.warn('Could not enqueue rules job (Redis may be offline):', err.message);
  }

  apiResponse(res, 200, result, 'Telemetry ingested');
}));

/* GET /api/telemetry/zones/:zoneId — readings for a zone */
router.get('/zones/:zoneId', asyncHandler(async (req, res) => {
  const { metric, from, to, limit } = req.query;
  const fromDate = from || new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
  const toDate   = to || new Date().toISOString();
  const readings = await telemetryService.getReadings(req.params.zoneId, metric, fromDate, toDate, parseInt(limit, 10) || 500);
  apiResponse(res, 200, readings);
}));

/* GET /api/telemetry/hubs/:hubId/latest — current snapshot per zone */
router.get('/hubs/:hubId/latest', asyncHandler(async (req, res) => {
  const zones = await telemetryService.getLatestPerZone(req.params.hubId);
  apiResponse(res, 200, zones);
}));

module.exports = router;
