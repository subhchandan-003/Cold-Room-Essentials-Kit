/* ------------------------------------------------------------------ *
 *  Hub routes                                                          *
 * ------------------------------------------------------------------ */
const router = require('express').Router();
const Hub    = require('../models/Hub');
const ColdRoomZone = require('../models/ColdRoomZone');
const { protect, restrictTo } = require('../middleware/auth');
const { asyncHandler, apiResponse, apiError } = require('../utils/helpers');

/* GET /api/hubs — list all hubs (with cold-room status rollup) */
router.get('/', protect, asyncHandler(async (req, res) => {
  const hubs = await Hub.find().lean();
  // Attach zone health summary
  const enriched = await Promise.all(hubs.map(async (h) => {
    const zones = await ColdRoomZone.find({ hubId: h.hubId }).lean();
    const hasCritical = zones.some((z) => z.healthStatus === 'critical');
    const hasWatch    = zones.some((z) => z.healthStatus === 'watch');
    return {
      ...h,
      coldRoomHealth: hasCritical ? 'critical' : hasWatch ? 'watch' : 'normal',
      zoneCount: zones.length,
    };
  }));
  apiResponse(res, 200, enriched);
}));

/* GET /api/hubs/:hubId */
router.get('/:hubId', protect, asyncHandler(async (req, res) => {
  const hub = await Hub.findOne({ hubId: req.params.hubId }).lean();
  if (!hub) return apiError(res, 404, 'Hub not found');
  const zones = await ColdRoomZone.find({ hubId: hub.hubId }).lean();
  apiResponse(res, 200, { ...hub, zones });
}));

/* POST /api/hubs — create a hub */
router.post('/', protect, restrictTo('admin', 'regional_ops'), asyncHandler(async (req, res) => {
  const hub = await Hub.create(req.body);
  apiResponse(res, 201, hub, 'Hub created');
}));

/* PATCH /api/hubs/:hubId */
router.patch('/:hubId', protect, restrictTo('admin', 'regional_ops', 'supervisor'), asyncHandler(async (req, res) => {
  const hub = await Hub.findOneAndUpdate({ hubId: req.params.hubId }, req.body, { new: true });
  if (!hub) return apiError(res, 404, 'Hub not found');
  apiResponse(res, 200, hub, 'Hub updated');
}));

module.exports = router;
