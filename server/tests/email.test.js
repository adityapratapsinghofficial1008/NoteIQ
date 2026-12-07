'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { verificationEmail, passwordResetEmail } = require('../services/email/templates');
const { escapeHtml } = require('../utils/sanitize');

test('escapeHtml neutralizes HTML metacharacters', () => {
  assert.equal(
    escapeHtml('<script>alert("x")</script> & \'quoted\''),
    '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;quoted&#39;',
  );
});

test('verification email escapes user names and keeps the activation URL', () => {
  const url = 'https://noteiq.test/verify-email?token=abc123';
  const email = verificationEmail('<img src=x onerror=alert(1)>', url, 24);

  assert.equal(email.subject, 'Verify your NoteIQ account');
  assert.ok(email.html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!email.html.includes('<img src=x onerror=alert(1)>'));
  assert.ok(email.html.includes(escapeHtml(url)));
  assert.ok(email.html.includes('expires in 24 hours'));
});

test('password reset email escapes user names and keeps the reset URL', () => {
  const url = 'https://noteiq.test/reset-password?token=def456';
  const email = passwordResetEmail('Ada <ada@example.com>', url, 30);

  assert.equal(email.subject, 'Reset your NoteIQ password');
  assert.ok(email.html.includes('Ada &lt;ada@example.com&gt;'));
  assert.ok(!email.html.includes('Ada <ada@example.com>'));
  assert.ok(email.html.includes(escapeHtml(url)));
  assert.ok(email.html.includes('expires in 30 minutes'));
});
