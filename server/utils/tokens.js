'use strict';

const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const COOKIE_NAMES = env.isProduction
  ? { access: '__Host-noteiq_at', refresh: '__Host-noteiq_rt' }
  : { access: 'noteiq_at', refresh: 'noteiq_rt' };

const OBJECT_ID = /^[a-fA-F0-9]{24}$/;

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function generateOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

function signAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), tv: user.tokenVersion || 0, type: 'access' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.ACCESS_TOKEN_TTL, jwtid: crypto.randomUUID() },
  );
}

function signRefreshToken(user) {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { sub: user._id.toString(), tv: user.tokenVersion || 0, type: 'refresh', jti },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.REFRESH_TOKEN_TTL },
  );
  return { token, jti };
}

function verifyToken(token, expectedType, secret) {
  const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
  if (payload.type !== expectedType || !payload.sub || !OBJECT_ID.test(String(payload.sub))) {
    const error = new Error('Invalid token');
    error.name = 'JsonWebTokenError';
    throw error;
  }
  return payload;
}

function cookieOptions(maxAge) {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'strict' : 'lax',
    path: '/',
    maxAge,
  };
}

function setSessionCookies(res, accessToken, refreshToken) {
  res.cookie(COOKIE_NAMES.access, accessToken, cookieOptions(env.accessTtlMs));
  res.cookie(COOKIE_NAMES.refresh, refreshToken, cookieOptions(env.refreshTtlMs));
}

function clearSessionCookies(res) {
  const options = cookieOptions(0);
  res.clearCookie(COOKIE_NAMES.access, options);
  res.clearCookie(COOKIE_NAMES.refresh, options);
}

module.exports = {
  COOKIE_NAMES,
  hashToken,
  generateOpaqueToken,
  signAccessToken,
  signRefreshToken,
  verifyToken,
  setSessionCookies,
  clearSessionCookies,
};
