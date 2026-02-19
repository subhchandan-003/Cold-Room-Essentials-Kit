/* ------------------------------------------------------------------ *
 *  Device routes                                                       *
 * ------------------------------------------------------------------ */
const router        = require('express').Router();
const deviceService = require('../services/deviceService');
const { protect, restrictTo } = require('../middleware/auth');
const { asyncHandler, apiResponse } = require('../utils/helpers');

/* POST /api/devices/hub-kit — commission a full hub kit */
router.post('/hub-kit', protect, restrictTo('admin', 'technician', 'regional_ops'), asyncHandler(async (req, res) => {
  const result = await deviceService.createHubKit({
    hubId: req.body.hubId,
    zones: req.body.zones,
    technicianId: req.user._id,
    technicianName: req.user.name,
  });
  apiResponse(res, 201, result, 'Hub kit commissioning started');
}));

/* POST /api/devices — register a single device */
router.post('/', protect, restrictTo('admin', 'technician'), asyncHandler(async (req, res) => {
  const device = await deviceService.registerDevice(req.body);
  apiResponse(res, 201, device, 'Device registered');
}));

/* PATCH /api/devices/commissioning/:hubId — update commissioning step */
router.patch('/commissioning/:hubId', protect, restrictTo('admin', 'technician'), asyncHandler(async (req, res) => {
  const log = await deviceService.updateCommissioningStep(
    req.params.hubId, req.body.step, req.body.passed, req.body.notes,
  );
  apiResponse(res, 200, log, 'Commissioning step updated');
}));

/* GET /api/devices?hubId=xxx */
router.get('/', protect, asyncHandler(async (req, res) => {
  const devices = await deviceService.getDevicesByHub(req.query.hubId);
  apiResponse(res, 200, devices);
}));

/* GET /api/devices/health/:hubId */
router.get('/health/:hubId', protect, asyncHandler(async (req, res) => {
  const health = await deviceService.getDeviceHealth(req.params.hubId);
  apiResponse(res, 200, health);
}));

module.exports = router;
