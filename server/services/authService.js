/* ------------------------------------------------------------------ *
 *  Auth service                                                        *
 * ------------------------------------------------------------------ */
const jwt    = require('jsonwebtoken');
const config = require('../config');
const User   = require('../models/User');

async function register({ name, email, password, role, hubIds, phone }) {
  const existing = await User.findOne({ email });
  if (existing) throw Object.assign(new Error('Email already registered'), { statusCode: 409 });
  const user = await User.create({ name, email, password, role, hubIds, phone });
  const token = signToken(user._id);
  return { user: sanitize(user), token };
}

async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw Object.assign(new Error('Invalid credentials'), { statusCode: 401 });
  }
  const token = signToken(user._id);
  return { user: sanitize(user), token };
}

function signToken(id) {
  return jwt.sign({ id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
}

function sanitize(user) {
  const obj = user.toObject();
  delete obj.password;
  return obj;
}

module.exports = { register, login };
