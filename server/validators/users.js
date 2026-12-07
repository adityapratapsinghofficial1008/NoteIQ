'use strict';

const { z } = require('zod');
const { cleanText } = require('../utils/sanitize');

const name = z.string().trim().min(2, 'Name must be at least 2 characters').max(100)
  .transform(cleanText).refine((value) => value.length >= 2, 'Name is invalid');

const currentClass = z.string().trim().min(1, 'Academic level is required').max(80)
  .transform(cleanText).refine((value) => value.length >= 1, 'Academic level is invalid');

const updateProfile = z.object({
  name: name.optional(),
  currentClass: currentClass.optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'No fields to update');

module.exports = { updateProfile };
