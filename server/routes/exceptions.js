/* ------------------------------------------------------------------ *
 *  Exception routes                                                    *
 * ------------------------------------------------------------------ */
const router           = require('express').Router();
const exceptionService = require('../services/exceptionService');
const { protect }      = require('../middleware/auth');
const { asyncHandler, apiResponse } = require('../utils/helpers');

/* GET /api/exceptions?hubId=xxx&status=open */
router.get('/', protect, asyncHandler(async (req, res) => {
  const { hubId, status, limit } = req.query;
  const list = await exceptionService.getExceptionsByHub(hubId, { status, limit: parseInt(limit, 10) });
  apiResponse(res, 200, list);
}));

/* GET /api/exceptions/:exceptionId */
router.get('/:exceptionId', protect, asyncHandler(async (req, res) => {
  const ex = await exceptionService.getExceptionDetail(req.params.exceptionId);
  apiResponse(res, 200, ex);
}));

/* POST /api/exceptions/:exceptionId/resolve */
router.post('/:exceptionId/resolve', protect, asyncHandler(async (req, res) => {
  const ex = await exceptionService.resolveException(req.params.exceptionId, req.user._id);
  apiResponse(res, 200, ex, 'Exception resolved');
}));

module.exports = router;
