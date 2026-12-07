'use strict';

function success(res, statusCode, message, data = undefined) {
  return res.status(statusCode).json({ success: true, ...(message ? { message } : {}), ...(data ? { data } : {}) });
}

function failure(res, statusCode, message, details = undefined) {
  return res.status(statusCode).json({ success: false, message, ...(details ? { details } : {}) });
}

module.exports = { success, failure };
