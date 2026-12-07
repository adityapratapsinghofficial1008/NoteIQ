'use strict';

const { escapeHtml } = require('../../utils/sanitize');

function layout({ title, preheader, body }) {
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#f4efe3;font-family:Georgia,'Times New Roman',serif;color:#2c2416;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe3;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffaf0;border:2px solid #d6c7a1;border-radius:16px;overflow:hidden;">
        <tr><td style="padding:28px 36px 18px;border-bottom:2px dashed #d6c7a1;">
          <div style="font-size:24px;font-weight:700;letter-spacing:-.5px;color:#2c2416;">Note<span style="color:#b85c38;">IQ</span></div>
          <div style="font-size:12px;color:#6b6252;margin-top:4px;font-family:'Courier New',monospace;">STUDY NOTES → PRACTICE TESTS</div>
        </td></tr>
        <tr><td style="padding:24px 36px;font-size:15px;line-height:1.7;">${body}</td></tr>
        <tr><td style="padding:20px 36px 30px;font-size:12px;color:#7a7060;border-top:1px solid #eadfca;">
          You are receiving this email because an action was requested on your NoteIQ account. If you did not request this, you can safely ignore this email.
          <div style="margin-top:8px;">&copy; ${new Date().getFullYear()} NoteIQ</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

function button(url, label) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 12px;"><tr><td style="border-radius:10px;background:#4a5d3a;">
    <a href="${escapeHtml(url)}" style="display:inline-block;padding:13px 26px;color:#fffaf0;text-decoration:none;font-weight:700;font-size:15px;font-family:Arial,sans-serif;">${escapeHtml(label)}</a>
  </td></tr></table>`;
}

function verificationEmail(name, url, hours) {
  const safeName = escapeHtml(name);
  return {
    subject: 'Verify your NoteIQ account',
    html: layout({
      title: 'Verify your email',
      preheader: 'Confirm your NoteIQ account',
      body: `
        <h1 style="font-size:24px;margin:0 0 12px;">Welcome to NoteIQ, ${safeName}.</h1>
        <p>Confirm your email address to start turning your study notes into practice tests.</p>
        ${button(url, 'Verify my email')}
        <p style="color:#6b6252;font-size:13px;">This link expires in ${Number(hours)} hours and can only be used once.</p>
        <p style="color:#6b6252;font-size:13px;word-break:break-all;">If the button does not work, copy this link:<br>${escapeHtml(url)}</p>`,
    }),
  };
}

function passwordResetEmail(name, url, minutes) {
  const safeName = escapeHtml(name);
  return {
    subject: 'Reset your NoteIQ password',
    html: layout({
      title: 'Reset your password',
      preheader: 'Password reset requested',
      body: `
        <h1 style="font-size:24px;margin:0 0 12px;">Hi ${safeName},</h1>
        <p>We received a request to reset the password for your NoteIQ account.</p>
        ${button(url, 'Reset my password')}
        <p style="color:#6b6252;font-size:13px;">This link expires in ${Number(minutes)} minutes and can only be used once. If you did not request a reset, no action is needed.</p>
        <p style="color:#6b6252;font-size:13px;word-break:break-all;">If the button does not work, copy this link:<br>${escapeHtml(url)}</p>`,
    }),
  };
}

module.exports = { verificationEmail, passwordResetEmail };
