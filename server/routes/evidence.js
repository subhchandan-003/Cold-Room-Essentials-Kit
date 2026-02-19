/* ------------------------------------------------------------------ *
 *  Evidence routes                                                     *
 * ------------------------------------------------------------------ */
const router          = require('express').Router();
const evidenceService = require('../services/evidenceService');
const { protect }     = require('../middleware/auth');
const { asyncHandler, apiResponse, apiError } = require('../utils/helpers');

/* GET /api/evidence/:alertId */
router.get('/:alertId', protect, asyncHandler(async (req, res) => {
  const pack = await evidenceService.buildEvidencePack(req.params.alertId);
  if (!pack) return apiError(res, 404, 'Alert not found');
  apiResponse(res, 200, pack);
}));

module.exports = router;
