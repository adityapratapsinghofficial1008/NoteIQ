'use strict';

const path = require('node:path');
const fs = require('node:fs');
const dotenv = require('dotenv');
const { z } = require('zod');

const rootEnv = path.resolve(__dirname, '..', '..', '.env');
const serverEnv = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(rootEnv)) dotenv.config({ path: rootEnv });
if (fs.existsSync(serverEnv)) dotenv.config({ path: serverEnv });

const bool = (defaultValue) => z.preprocess((value) => {
  if (value === undefined || value === '') return defaultValue;
  if (typeof value === 'boolean') return value;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}, z.boolean());

const integer = (fallback, min) => z.preprocess((value) => {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : value;
}, z.number().int().min(min));

const secret = z.string()
  .min(32, 'must be at least 32 characters')
  .refine((value) => !/paste_|example|change_|your_|placeholder|sample|test-secret/i.test(value), 'must not be a placeholder');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: integer(5000, 1),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  MONGODB_DB_NAME: z.string().min(1).default('noteiq'),
  JWT_ACCESS_SECRET: secret,
  JWT_REFRESH_SECRET: secret,
  ACCESS_TOKEN_TTL: z.string().min(1).default('15m'),
  REFRESH_TOKEN_TTL: z.string().min(1).default('7d'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  SERVER_URL: z.string().url().default('http://localhost:5000'),
  TRUST_PROXY: bool(false),

  EMAIL_PROVIDER: z.enum(['smtp', 'brevo']).default('brevo'),
  BREVO_API_KEY: z.string().trim().optional(),
  SMTP_HOST: z.string().min(1).default('smtp-relay.brevo.com'),
  SMTP_PORT: integer(587, 1),
  SMTP_SECURE: bool(false),
  SMTP_REQUIRE_TLS: bool(true),
  SMTP_USER: z.string().min(1).optional(),
  SMTP_PASS: z.string().min(1).optional(),
  SMTP_FROM: z.string().min(1).default('NoteIQ <no-reply@example.com>'),

  AI_PROVIDER: z.enum(['openai-compatible', 'anthropic', 'ollama', 'groq', 'mistral']).default('groq'),
  AI_BASE_URL: z.union([z.string().url(), z.literal('')]).default(''),
  AI_API_KEY: z.string().min(1, 'AI_API_KEY is required'),
  AI_MODEL: z.string().min(1).default('llama-3.3-70b-versatile'),
  AI_TIMEOUT_MS: integer(60000, 1000),
  AI_MAX_REQUEST_MS: integer(180000, 5000),
  AI_MAX_RETRIES: integer(2, 0),
  AI_MAX_INPUT_CHARS: integer(24000, 2000),

  MAX_FILE_SIZE: integer(10 * 1024 * 1024, 1024),
  MAX_EXTRACTED_CHARS: integer(120000, 1000),
  MIN_EXTRACTED_CHARS: integer(100, 20),
  MAX_DECOMPRESSED_BYTES: integer(50 * 1024 * 1024, 1024 * 1024),
  MAX_ARCHIVE_ENTRIES: integer(200, 10),
  MAX_PDF_PAGES: integer(300, 1),
  UPLOAD_DIR: z.string().min(1).default('./uploads/tmp'),

  EMAIL_VERIFICATION_EXPIRY: z.string().min(1).default('24h'),
  PASSWORD_RESET_EXPIRY: z.string().min(1).default('30m'),
  MARKS_PER_QUESTION: z.preprocess((value) => (value === undefined || value === '' ? 1 : Number(value)), z.number().min(0.1).max(100)),
  GRADING_THRESHOLDS: z.string().default('A+:90,A:80,B+:70,B:60,C:50,D:40'),
  GENERATION_RATE_LIMIT: integer(10, 1),
  RESEND_COOLDOWN_MINUTES: integer(2, 0),
}).superRefine((data, ctx) => {
  if (data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET) {
    ctx.addIssue({ code: 'custom', path: ['JWT_REFRESH_SECRET'], message: 'must be different from JWT_ACCESS_SECRET' });
  }
  if (data.EMAIL_PROVIDER === 'brevo' && !data.BREVO_API_KEY) {
    ctx.addIssue({ code: 'custom', path: ['BREVO_API_KEY'], message: 'is required when EMAIL_PROVIDER=brevo' });
  }
  if (data.EMAIL_PROVIDER === 'smtp' && (!data.SMTP_USER || !data.SMTP_PASS)) {
    ctx.addIssue({ code: 'custom', path: ['SMTP_USER'], message: 'and SMTP_PASS are required when EMAIL_PROVIDER=smtp' });
  }
  if (data.NODE_ENV === 'production') {
    for (const key of ['CLIENT_URL', 'SERVER_URL']) {
      const value = data[key];
      if (!value.startsWith('https://') || /localhost|127\.0\.0\.1/i.test(value)) {
        ctx.addIssue({ code: 'custom', path: [key], message: 'must be a public HTTPS URL in production' });
      }
    }
    if (data.EMAIL_PROVIDER === 'smtp' && data.SMTP_PORT !== 465 && !data.SMTP_REQUIRE_TLS) {
      ctx.addIssue({ code: 'custom', path: ['SMTP_REQUIRE_TLS'], message: 'must be true in production for non-465 SMTP' });
    }
  }
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((issue) => `- ${issue.path.join('.')}: ${issue.message}`).join('\n');
  console.error(`Invalid backend configuration:\n${issues}`);
  process.exit(1);
}

function parseDuration(value) {
  const match = /^(\d+)\s*(ms|s|m|h|d)$/i.exec(String(value).trim());
  if (!match) return 0;
  const amount = Number(match[1]);
  const multipliers = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return amount * multipliers[match[2].toLowerCase()];
}

function parseThresholds(value) {
  const entries = String(value)
    .split(',')
    .map((part) => part.trim().split(':'))
    .filter(([grade, score]) => grade && Number.isFinite(Number(score)))
    .map(([grade, score]) => ({ grade: grade.trim(), minimum: Number(score) }))
    .sort((a, b) => b.minimum - a.minimum);
  return entries.length ? entries : [
    { grade: 'A+', minimum: 90 },
    { grade: 'A', minimum: 80 },
    { grade: 'B+', minimum: 70 },
    { grade: 'B', minimum: 60 },
    { grade: 'C', minimum: 50 },
    { grade: 'D', minimum: 40 },
  ];
}

const raw = parsed.data;
const isProduction = raw.NODE_ENV === 'production';

module.exports = {
  ...raw,
  isProduction,
  isTest: raw.NODE_ENV === 'test',
  allowedOrigins: [...new Set([raw.CLIENT_URL, raw.SERVER_URL])],
  accessTtlMs: parseDuration(raw.ACCESS_TOKEN_TTL) || 15 * 60 * 1000,
  refreshTtlMs: parseDuration(raw.REFRESH_TOKEN_TTL) || 7 * 24 * 60 * 60 * 1000,
  verificationTtlMs: parseDuration(raw.EMAIL_VERIFICATION_EXPIRY) || 24 * 60 * 60 * 1000,
  passwordResetTtlMs: parseDuration(raw.PASSWORD_RESET_EXPIRY) || 30 * 60 * 1000,
  gradingThresholds: parseThresholds(raw.GRADING_THRESHOLDS),
  uploadDir: path.isAbsolute(raw.UPLOAD_DIR) ? raw.UPLOAD_DIR : path.resolve(__dirname, '..', raw.UPLOAD_DIR),
};
