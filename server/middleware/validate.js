'use strict';

const fs = require('node:fs');
const { failure } = require('../utils/apiResponse');

function removeUploadedFile(req) {
  if (!req.file?.path) return;
  try { fs.unlinkSync(req.file.path); } catch { /* ignore */ }
}

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      removeUploadedFile(req);
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      return failure(res, 400, 'Please check the information you provided.', details);
    }
    req[source] = result.data;
    return next();
  };
}

function validateAll(...args) {
  const checks = [];
  for (let index = 0; index < args.length; index += 2) checks.push([args[index], args[index + 1]]);
  return (req, res, next) => {
    for (const [schema, source] of checks) {
      const result = schema.safeParse(req[source]);
      if (!result.success) {
        removeUploadedFile(req);
        const details = result.error.issues.map((issue) => ({
          field: `${source}.${issue.path.join('.')}`,
          message: issue.message,
        }));
        return failure(res, 400, 'Please check the information you provided.', details);
      }
      req[source] = result.data;
    }
    return next();
  };
}

module.exports = { validate, validateAll };
