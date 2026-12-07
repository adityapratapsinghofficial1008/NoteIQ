'use strict';

const User = require('../models/User');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { COOKIE_NAMES, verifyToken } = require('../utils/tokens');
const env = require('../config/env');

const OBJECT_ID = /^[a-fA-F0-9]{24}$/;

function readAccessToken(req) {
  if (req.cookies?.[COOKIE_NAMES.access]) return req.cookies[COOKIE_NAMES.access];
  const header = req.get('authorization');
  if (header && /^Bearer\s+/i.test(header)) return header.replace(/^Bearer\s+/i, '').trim();
  return null;
}

const authenticate = asyncHandler(async (req, _res, next) => {
  const token = readAccessToken(req);
  if (!token) throw ApiError.unauthorized('Please log in to continue');
  let payload;
  try {
    payload = verifyToken(token, 'access', env.JWT_ACCESS_SECRET);
  } catch {
    throw ApiError.unauthorized('Your session has expired. Please log in again.');
  }
  if (!OBJECT_ID.test(String(payload.sub))) {
    throw ApiError.unauthorized('Your session is no longer valid. Please log in again.');
  }
  const user = await User.findById(payload.sub).select('+tokenVersion').lean();
  if (!user || (user.tokenVersion || 0) !== (payload.tv || 0)) {
    throw ApiError.unauthorized('Your session is no longer valid. Please log in again.');
  }
  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    currentClass: user.currentClass,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
  return next();
});

function requireVerified(req, _res, next) {
  if (!req.user?.isEmailVerified) {
    return next(ApiError.forbidden('Please verify your email address first.'));
  }
  return next();
}

module.exports = { authenticate, requireVerified };
