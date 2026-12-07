'use strict';

const nodemailer = require('nodemailer');
const env = require('../../config/env');
const logger = require('../../utils/logger');
const ApiError = require('../../utils/apiError');
const { verificationEmail, passwordResetEmail } = require('./templates');

function parseSender(value) {
  const input = String(value || '').trim();
  const match = /^(.*?)<([^>]+)>$/.exec(input);
  if (match) {
    const name = match[1].trim().replace(/^"|"$/g, '') || 'NoteIQ';
    return { name, email: match[2].trim() };
  }
  return { name: 'NoteIQ', email: input };
}

const sender = parseSender(env.SMTP_FROM);
const useBrevoApi = env.EMAIL_PROVIDER === 'brevo';

let transporter;
if (!useBrevoApi) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    requireTLS: env.SMTP_REQUIRE_TLS,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    tls: { minVersion: 'TLSv1.2' },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

async function sendWithBrevo({ to, subject, html }) {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': env.BREVO_API_KEY,
    },
    body: JSON.stringify({ sender, to: [{ email: to }], subject, htmlContent: html }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`Brevo API rejected the message with status ${response.status}`);
  }
}

async function sendMail({ to, subject, html }) {
  try {
    if (useBrevoApi) {
      await sendWithBrevo({ to, subject, html });
    } else {
      await transporter.sendMail({ from: env.SMTP_FROM, to, subject, html });
    }
  } catch (error) {
    logger.error('Email delivery failed', {
      provider: useBrevoApi ? 'brevo' : 'smtp',
      ...(env.isProduction ? {} : { error: error?.message }),
    });
    throw ApiError.internal('We could not send the email right now. Please try again later.');
  }
}

function actionUrl(path, token) {
  return `${env.CLIENT_URL.replace(/\/$/, '')}${path}?token=${encodeURIComponent(token)}`;
}

function sendVerificationEmail(user, rawToken) {
  return sendMail({
    to: user.email,
    ...verificationEmail(user.name, actionUrl('/verify-email', rawToken), Math.round(env.verificationTtlMs / 3600000)),
  });
}

function sendPasswordResetEmail(user, rawToken) {
  return sendMail({
    to: user.email,
    ...passwordResetEmail(user.name, actionUrl('/reset-password', rawToken), Math.round(env.passwordResetTtlMs / 60000)),
  });
}

module.exports = { sendVerificationEmail, sendPasswordResetEmail };
