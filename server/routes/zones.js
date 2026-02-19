/* ------------------------------------------------------------------ *
 *  Zone routes                                                         *
 * ------------------------------------------------------------------ */
const router = require('express').Router();
const ColdRoomZone  = require('../models/ColdRoomZone');
const ZoneRollup    = require('../models/ZoneRollup');
const SensorReading = require('../models/SensorReading');
const { protect } = require('../middleware/auth');
const { asyncHandler, apiResponse, apiError } = require('../utils/helpers');

/* GET /api/zones?hubId=xxx */
router.get('/', protect, asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.hubId) q.hubId = req.query.hubId;
  const zones = await ColdRoomZone.find(q).lean();
  apiResponse(res, 200, zones);
}));

/* GET /api/zones/:zoneId */
router.get('/:zoneId', protect, asyncHandler(async (req, res) => {
  const zone = await ColdRoomZone.findOne({ zoneId: req.params.zoneId }).lean();
  if (!zone) return apiError(res, 404, 'Zone not found');
  apiResponse(res, 200, zone);
}));

/* GET /api/zones/:zoneId/readings?metric=temperature&from=...&to=... */
router.get('/:zoneId/readings', protect, asyncHandler(async (req, res) => {
  const { metric, from, to, limit } = req.query;
  const fromDate = from || new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
  const toDate   = to || new Date().toISOString();
  const readings = await SensorReading.find({
    zoneId: req.params.zoneId,
    ...(metric && { metric }),
    timestamp: { $gte: new Date(fromDate), $lte: new Date(toDate) },
  }).sort({ timestamp: 1 }).limit(parseInt(limit, 10) || 1000).lean();
  apiResponse(res, 200, readings);
}));

/* GET /api/zones/:zoneId/rollups?granularity=hour&from=...&to=... */
router.get('/:zoneId/rollups', protect, asyncHandler(async (req, res) => {
  const { granularity, from, to } = req.query;
  const fromDate = from || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const toDate   = to || new Date().toISOString();
  const rollups = await ZoneRollup.find({
    zoneId: req.params.zoneId,
    ...(granularity && { granularity }),
    timeBucket: { $gte: new Date(fromDate), $lte: new Date(toDate) },
  }).sort({ timeBucket: 1 }).lean();
  apiResponse(res, 200, rollups);
}));

/* PATCH /api/zones/:zoneId */
router.patch('/:zoneId', protect, asyncHandler(async (req, res) => {
  const zone = await ColdRoomZone.findOneAndUpdate(
    { zoneId: req.params.zoneId }, req.body, { new: true },
  );
  if (!zone) return apiError(res, 404, 'Zone not found');
  apiResponse(res, 200, zone);
}));

module.exports = router;
