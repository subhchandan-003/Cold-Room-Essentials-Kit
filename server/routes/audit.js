/* ------------------------------------------------------------------ *
 *  Audit routes                                                        *
 * ------------------------------------------------------------------ */
const router       = require('express').Router();
const auditService = require('../services/auditService');
const { protect, restrictTo } = require('../middleware/auth');
const { asyncHandler, apiResponse } = require('../utils/helpers');

/* GET /api/audit?entityType=Alert&entityId=ALR-xxxx */
router.get('/', protect, restrictTo('admin', 'supervisor', 'regional_ops'), asyncHandler(async (req, res) => {
  const { entityType, entityId, actorId, limit } = req.query;
  let events;
  if (actorId) {
    events = await auditService.getByActor(actorId, parseInt(limit, 10));
  } else {
    events = await auditService.getByEntity(entityType, entityId, parseInt(limit, 10));
  }
  apiResponse(res, 200, events);
}));

module.exports = router;
