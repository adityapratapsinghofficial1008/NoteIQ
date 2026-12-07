'use strict';

const express = require('express');
const controller = require('../controllers/authController');
const { validate } = require('../middleware/validate');
const auth = require('../middleware/auth');
const { authLimiter, refreshLimiter, logoutLimiter, verificationLimiter, passwordResetLimiter } = require('../middleware/rateLimits');
const schemas = require('../validators/auth');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.post('/register', authLimiter, validate(schemas.register), asyncHandler(controller.register));
router.post('/login', authLimiter, validate(schemas.login), asyncHandler(controller.login));
router.post('/logout', logoutLimiter, asyncHandler(controller.logout));
router.post('/refresh', refreshLimiter, asyncHandler(controller.refresh));
router.get('/verify-email', verificationLimiter, validate(schemas.verifyEmail, 'query'), asyncHandler(controller.verifyEmail));
router.post('/verify-email', verificationLimiter, validate(schemas.verifyEmail), asyncHandler(controller.verifyEmail));
router.post('/resend-verification', verificationLimiter, validate(schemas.emailOnly), asyncHandler(controller.resendVerification));
router.post('/forgot-password', passwordResetLimiter, validate(schemas.emailOnly), asyncHandler(controller.forgotPassword));
router.post('/reset-password', passwordResetLimiter, validate(schemas.resetPassword), asyncHandler(controller.resetPassword));
router.get('/me', auth.authenticate, asyncHandler(controller.me));
module.exports = router;
