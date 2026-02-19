/* ------------------------------------------------------------------ *
 *  JWT auth middleware                                                  *
 * ------------------------------------------------------------------ */
const jwt    = require('jsonwebtoken');
const config = require('../config');
const User   = require('../models/User');
const { apiError } = require('../utils/helpers');

/** Protect route — requires valid Bearer token. */
async function protect(req, res, next) {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return apiError(res, 401, 'Not authenticated');

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    const user = await User.findById(decoded.id).select('+password');
    if (!user || !user.active) return apiError(res, 401, 'User no longer exists or inactive');
    req.user = user;
    next();
  } catch (err) {
    return apiError(res, 401, 'Invalid token');
  }
}

/** Restrict to specific roles. */
function restrictTo(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return apiError(res, 403, 'Insufficient permissions');
    }
    next();
  };
}

/** Authenticate a device gateway by its token header. */
async function deviceAuth(req, res, next) {
  const deviceToken = req.headers['x-device-token'];
  if (!deviceToken) return apiError(res, 401, 'Missing device token');

  const Device = require('../models/Device');
  const device = await Device.findOne({ token: deviceToken, status: 'active' });
  if (!device) return apiError(res, 401, 'Invalid device token');

  req.device = device;
  next();
}

module.exports = { protect, restrictTo, deviceAuth };
