'use strict';

const { z } = require('zod');
const { cleanText } = require('../utils/sanitize');

const questionTypes = z.array(z.enum(['SCQ', 'MCQ', 'NAT']))
  .min(1, 'Select at least one question type')
  .max(3)
  .refine((values) => new Set(values).size === values.length, 'Duplicate question types are not allowed');

const parseTypes = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [value];
  } catch {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
};

const generate = z.object({
  testName: z.string().trim().min(3, 'Test name must be at least 3 characters').max(120)
    .transform(cleanText)
    .refine((value) => value.length >= 3, 'Test name is invalid'),
  questionCount: z.preprocess((value) => (typeof value === 'string' ? Number(value) : value),
    z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(20), z.literal(25), z.literal(30)])),
  questionTypes: z.preprocess(parseTypes, questionTypes),
  idempotencyKey: z.string().trim().min(8).max(100).regex(/^[A-Za-z0-9_-]+$/, 'Invalid request key'),
}).strict();

const listQuery = z.object({
  page: z.preprocess((v) => (v === undefined || v === '' ? 1 : Number(v)), z.number().int().min(1).max(1000)).default(1),
  limit: z.preprocess((v) => (v === undefined || v === '' ? 8 : Number(v)), z.number().int().min(1).max(50)).default(8),
}).strip();

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');
const testIdParam = z.object({ testId: objectId }).strict();
const attemptIdParam = z.object({ attemptId: objectId }).strict();

const submit = z.object({
  answers: z.array(z.object({
    index: z.number().int().min(0).max(29),
    answer: z.union([z.string().max(500), z.number(), z.array(z.string().max(100)).max(10), z.null()]),
  }).strict()).max(30).default([]),
}).strict();

module.exports = { generate, listQuery, testIdParam, submit, attemptIdParam, objectId };
