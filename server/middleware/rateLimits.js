'use strict';

const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const limiter = (windowMs, max, message, keyGenerator) => rateLimit({
  windowMs,
  max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message },
  ...(keyGenerator ? { keyGenerator } : {}),
});

const accountAndIp = (req) => `${req.user?.id || 'anonymous'}:${req.ip}`;

module.exports = {
  authLimiter: limiter(15 * 60 * 1000, 20, 'Too many authentication attempts. Please wait and try again.'),
  refreshLimiter: limiter(15 * 60 * 1000, 60, 'Too many session refresh attempts. Please wait and try again.'),
  logoutLimiter: limiter(15 * 60 * 1000, 40, 'Too many logout attempts. Please wait and try again.'),
  verificationLimiter: limiter(15 * 60 * 1000, 10, 'Too many verification requests. Please wait before trying again.'),
  passwordResetLimiter: limiter(15 * 60 * 1000, 10, 'Too many password reset requests. Please wait before trying again.'),
  generationLimiter: limiter(60 * 60 * 1000, env.GENERATION_RATE_LIMIT, 'You have reached the test generation limit. Please try again later.', accountAndIp),
  submissionLimiter: limiter(15 * 60 * 1000, 30, 'Too many submissions. Please wait before trying again.', accountAndIp),
};
