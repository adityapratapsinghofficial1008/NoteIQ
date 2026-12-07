'use strict';

const express = require('express');
const controller = require('../controllers/attemptController');
const { validate, validateAll } = require('../middleware/validate');
const { authenticate, requireVerified } = require('../middleware/auth');
const { submissionLimiter } = require('../middleware/rateLimits');
const schemas = require('../validators/tests');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(authenticate, requireVerified);
router.post('/:testId/submit', submissionLimiter, validateAll(schemas.testIdParam, 'params', schemas.submit, 'body'), asyncHandler(controller.submit));
router.get('/', validate(schemas.listQuery, 'query'), asyncHandler(controller.listAttempts));
router.get('/:attemptId', validate(schemas.attemptIdParam, 'params'), asyncHandler(controller.getAttempt));
module.exports = router;
