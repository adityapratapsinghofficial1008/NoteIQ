'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/apiError');

const ALLOWED = Object.freeze({
  '.pdf': new Set(['application/pdf', 'application/x-pdf']),
  '.ppt': new Set(['application/vnd.ms-powerpoint', 'application/x-mspowerpoint']),
  '.pptx': new Set(['application/vnd.openxmlformats-officedocument.presentationml.presentation']),
  '.doc': new Set(['application/msword', 'application/x-msword']),
  '.docx': new Set(['application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
});

fs.mkdirSync(env.uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, env.uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: env.MAX_FILE_SIZE, files: 1, fields: 12, parts: 14 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mimes = ALLOWED[ext];
    if (!mimes || !mimes.has(String(file.mimetype || '').toLowerCase())) {
      return cb(new ApiError(400, 'Unsupported file. Upload a PDF, PPT, PPTX, DOC, or DOCX document.'));
    }
    return cb(null, true);
  },
});

module.exports = { singleDocument: upload.single('document'), ALLOWED };
