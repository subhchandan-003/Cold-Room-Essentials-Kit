/* ------------------------------------------------------------------ *
 *  Alert routes                                                        *
 * ------------------------------------------------------------------ */
const router       = require('express').Router();
const rulesService = require('../services/rulesService');
const { protect }  = require('../middleware/auth');
const { asyncHandler, apiResponse } = require('../utils/helpers');

/* GET /api/alerts?hubId=xxx&status=open&severity=critical */
router.get('/', protect, asyncHandler(async (req, res) => {
  const { hubId, zoneId, status, severity, limit } = req.query;
  let alerts;
  if (zoneId) {
    alerts = await rulesService.getAlertsByZone(zoneId, { status, limit: parseInt(limit, 10) });
  } else {
    alerts = await rulesService.getAlertsByHub(hubId, { status, severity, limit: parseInt(limit, 10) });
  }
  apiResponse(res, 200, alerts);
}));

/* GET /api/alerts/:alertId/actions */
router.get('/:alertId/actions', protect, asyncHandler(async (req, res) => {
  const actions = await rulesService.getAlertActions(req.params.alertId);
  apiResponse(res, 200, actions);
}));

/* POST /api/alerts/:alertId/acknowledge */
router.post('/:alertId/acknowledge', protect, asyncHandler(async (req, res) => {
  const alert = await rulesService.acknowledgeAlert(
    req.params.alertId,
    req.user._id,
    req.user.name,
    req.body.actionType,
    req.body.notes,
  );
  apiResponse(res, 200, alert, 'Alert acknowledged');
}));

/* POST /api/alerts/:alertId/resolve */
router.post('/:alertId/resolve', protect, asyncHandler(async (req, res) => {
  const alert = await rulesService.resolveAlert(
    req.params.alertId,
    req.user._id,
    req.user.name,
    req.body.notes,
  );
  apiResponse(res, 200, alert, 'Alert resolved');
}));

module.exports = router;
