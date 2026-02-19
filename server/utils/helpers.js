/* ------------------------------------------------------------------ *
 *  Shared helpers                                                      *
 * ------------------------------------------------------------------ */

/** Wrap async route handlers so thrown errors reach Express error MW. */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/** Build a standard API response envelope. */
function apiResponse(res, statusCode, data, message = 'OK') {
  return res.status(statusCode).json({ success: statusCode < 400, message, data });
}

/** Build a standard error envelope. */
function apiError(res, statusCode, message, details = null) {
  const body = { success: false, message };
  if (details) body.details = details;
  return res.status(statusCode).json(body);
}

module.exports = { asyncHandler, apiResponse, apiError };
