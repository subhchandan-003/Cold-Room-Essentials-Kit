/* ------------------------------------------------------------------ *
 *  Auth routes                                                         *
 * ------------------------------------------------------------------ */
const router      = require('express').Router();
const authService = require('../services/authService');
const { asyncHandler, apiResponse } = require('../utils/helpers');

/* POST /api/auth/register */
router.post('/register', asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  apiResponse(res, 201, result, 'User registered');
}));

/* POST /api/auth/login */
router.post('/login', asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  apiResponse(res, 200, result, 'Login successful');
}));

module.exports = router;
