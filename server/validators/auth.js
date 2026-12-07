'use strict';

const { z } = require('zod');
const { cleanText } = require('../utils/sanitize');

const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must be at most 128 characters long')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 bytes long')
  .refine((value) => !/[\u0000-\u001F\u007F]/.test(value), 'Password contains invalid characters')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/\d/, 'Password must contain a number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain a special character');

const safeString = (min, max, label) => z.string()
  .trim()
  .min(min, `${label} is too short`)
  .max(max, `${label} is too long`)
  .transform(cleanText)
  .refine((value) => value.length >= min, `${label} is invalid`);

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(254);
const token = z.string().regex(/^[a-f0-9]{64}$/i, 'Invalid or expired link');

const register = z.object({
  name: safeString(2, 100, 'Full name'),
  email,
  password: passwordSchema,
  currentClass: safeString(1, 80, 'Academic level'),
}).strict();

const login = z.object({
  email,
  password: z.string().min(1, 'Password is required').max(128),
}).strict();

const emailOnly = z.object({ email }).strict();
const verifyEmail = z.object({ token });
const resetPassword = z.object({ token, password: passwordSchema }).strict();

module.exports = { register, login, emailOnly, verifyEmail, resetPassword, passwordSchema, email };
