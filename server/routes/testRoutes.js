'use strict';

const express = require('express');
const controller = require('../controllers/testController');
const { validate } = require('../middleware/validate');
const { authenticate, requireVerified } = require('../middleware/auth');
const { singleDocument } = require('../middleware/upload');
const { generationLimiter } = require('../middleware/rateLimits');
const schemas = require('../validators/tests');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(authenticate, requireVerified);
router.post('/generate', generationLimiter, singleDocument, validate(schemas.generate), asyncHandler(controller.generate));
router.get('/', validate(schemas.listQuery, 'query'), asyncHandler(controller.listTests));
router.get('/:testId', validate(schemas.testIdParam, 'params'), asyncHandler(controller.getTest));
router.delete('/:testId', validate(schemas.testIdParam, 'params'), asyncHandler(controller.deleteTest));
module.exports = router;
