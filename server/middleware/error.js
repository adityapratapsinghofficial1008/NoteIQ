'use strict';

const fs = require('node:fs/promises');
const multer = require('multer');
const { ZodError } = require('zod');
const ApiError = require('../utils/apiError');
const { failure } = require('../utils/apiResponse');
const logger = require('../utils/logger');
const env = require('../config/env');

function notFoundHandler(req, res) {
  return failure(res, 404, `Route not found: ${req.method} ${req.path}`);
}

async function errorHandler(err, req, res, _next) {
  let status = err.statusCode || 500;
  let message = 'Something went wrong. Please try again later.';
  let details;

  if (err instanceof ApiError) {
    status = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    status = 400;
    message = 'Please check the information you provided.';
    details = err.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
  } else if (err instanceof multer.MulterError) {
    status = 400;
    if (err.code === 'LIMIT_FILE_SIZE') message = `File is too large. Maximum size is ${Math.round(env.MAX_FILE_SIZE / 1024 / 1024)} MB.`;
    else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') message = 'Upload exactly one document in the "document" field.';
    else message = 'The document could not be uploaded. Please try again.';
  } else if (err?.code === 11000) {
    status = 409;
    message = String(err.message).includes('email') ? 'An account with this email already exists.' : 'This request has already been processed.';
  } else if (err?.name === 'CastError' || err?.name === 'ValidationError') {
    status = 400;
    message = 'Invalid data provided.';
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON.';
  } else if (err?.status === 413) {
    status = 413;
    message = 'Request payload is too large.';
  } else if (err?.message === 'Origin not allowed') {
    status = 403;
    message = 'Request origin is not allowed.';
  }

  if (status >= 500) {
    logger.error('Request failed', {
      method: req.method,
      path: req.path,
      status,
      error: err?.name || 'Error',
      ...(err?.code ? { code: err.code } : {}),
      ...(!env.isProduction && err?.stack ? { stack: err.stack } : {}),
    });
  }

  if (status >= 400 && req.file?.path) {
    await fs.unlink(req.file.path).catch(() => {});
  }

  return failure(res, status, message, details);
}

module.exports = { errorHandler, notFoundHandler };
