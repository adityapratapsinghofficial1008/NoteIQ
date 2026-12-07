'use strict';

const express = require('express');
const controller = require('../controllers/userController');
const { validate } = require('../middleware/validate');
const { authenticate, requireVerified } = require('../middleware/auth');
const { updateProfile } = require('../validators/users');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
router.use(authenticate, requireVerified);
router.get('/profile', controller.getProfile);
router.patch('/profile', validate(updateProfile), asyncHandler(controller.updateProfile));
router.get('/dashboard', asyncHandler(controller.dashboard));
module.exports = router;
