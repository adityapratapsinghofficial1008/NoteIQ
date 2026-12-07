'use strict';

const ApiError = require('../utils/apiError');
const env = require('../config/env');

const allowed = new Set(env.allowedOrigins.map((origin) => origin.replace(/\/$/, '')));

function checkOrigin(req, _res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();

  const origin = req.get('origin');
  if (origin) {
    const normalized = origin.replace(/\/$/, '');
    if (!allowed.has(normalized)) return next(ApiError.forbidden('Request origin is not allowed.'));
    return next();
  }

  const referer = req.get('referer');
  if (referer) {
    let originFromReferer = null;
    try {
      const url = new URL(referer);
      originFromReferer = `${url.protocol}//${url.host}`;
    } catch {
      originFromReferer = null;
    }
    if (!originFromReferer || !allowed.has(originFromReferer)) {
      return next(ApiError.forbidden('Request origin is not allowed.'));
    }
    return next();
  }

  const fetchSite = req.get('sec-fetch-site');
  if (fetchSite && !['same-origin', 'same-site', 'none'].includes(fetchSite)) {
    return next(ApiError.forbidden('Request origin is not allowed.'));
  }
  return next();
}

module.exports = { checkOrigin };
