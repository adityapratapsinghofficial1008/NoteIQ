'use strict';

const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { success } = require('../utils/apiResponse');
const logger = require('../utils/logger');
const { hashToken, generateOpaqueToken, signAccessToken, signRefreshToken, setSessionCookies, clearSessionCookies, COOKIE_NAMES, verifyToken } = require('../utils/tokens');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../services/email');
const env = require('../config/env');

const DUMMY_PASSWORD_HASH = '$2b$12$ohXYCee5Tq1dd0lqpSVmnun6rzp9FD.7m50IUyC3fj1ETOczOsE4m';

async function issueSession(res, user) {
  const accessToken = signAccessToken(user);
  const { token: refreshToken, jti } = signRefreshToken(user);
  user.refreshTokenHash = hashToken(jti);
  await user.save();
  setSessionCookies(res, accessToken, refreshToken);
  return user.toPublic();
}

async function register(req, res) {
  const { name, email, password, currentClass } = req.body;
  const existing = await User.exists({ email });
  if (existing) {
    return success(res, 201, 'If this email can be registered, we sent a verification link. Check your inbox.', {
      verificationExpiresAt: new Date(Date.now() + env.verificationTtlMs),
    });
  }

  const rawToken = generateOpaqueToken();
  const user = new User({
    name,
    email,
    password,
    currentClass,
    isEmailVerified: false,
    emailVerificationTokenHash: hashToken(rawToken),
    emailVerificationExpires: new Date(Date.now() + env.verificationTtlMs),
    verificationSentAt: new Date(),
  });
  await user.save();

  try {
    await sendVerificationEmail(user, rawToken);
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    throw error;
  }

  return success(res, 201, 'Account created. Check your inbox to verify your email address.', {
    email: user.email,
    verificationExpiresAt: user.emailVerificationExpires,
  });
}

async function verifyEmail(req, res) {
  const tokenHash = hashToken(req.body?.token || req.query?.token);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpires +verificationSentAt');
  if (!user) {
    throw ApiError.badRequest('This verification link is invalid or has expired. Request a new one.');
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpires = null;
  user.verificationSentAt = null;
  await user.save();

  return success(res, 200, 'Your email is verified. You can now log in to NoteIQ.');
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password +tokenVersion +refreshTokenHash +isEmailVerified');
  const hash = user?.password || DUMMY_PASSWORD_HASH;
  const ok = await bcrypt.compare(String(password || ''), hash);

  if (!user || !ok) {
    throw ApiError.unauthorized('Incorrect email or password.');
  }
  if (!user.isEmailVerified) {
    throw new ApiError(403, 'Please verify your email address before logging in. Check your inbox or request a new link.', {
      verificationRequired: true,
    });
  }

  const profile = await issueSession(res, user);
  return success(res, 200, `Welcome back, ${user.name.split(' ')[0]}!`, { user: profile });
}

async function logout(req, res) {
  const token = req.cookies?.[COOKIE_NAMES.refresh];
  if (token) {
    try {
      const payload = verifyToken(token, 'refresh', env.JWT_REFRESH_SECRET);
      if (!req.user || String(req.user.id) === String(payload.sub)) {
        await User.updateOne(
          { _id: payload.sub, refreshTokenHash: hashToken(payload.jti) },
          { $set: { refreshTokenHash: null } },
        );
      }
    } catch {}
  }

  clearSessionCookies(res);
  return success(res, 200, 'You have been logged out.');
}

async function refresh(req, res) {
  const token = req.cookies?.[COOKIE_NAMES.refresh];
  if (!token) throw ApiError.unauthorized('No active session.');

  let payload;
  try {
    payload = verifyToken(token, 'refresh', env.JWT_REFRESH_SECRET);
  } catch {
    clearSessionCookies(res);
    throw ApiError.unauthorized('Your session has expired. Please log in again.');
  }

  const accessToken = signAccessToken({ _id: payload.sub, tokenVersion: payload.tv });
  const { token: nextRefreshToken, jti: nextJti } = signRefreshToken({ _id: payload.sub, tokenVersion: payload.tv });
  const rotated = await User.findOneAndUpdate(
    { _id: payload.sub, tokenVersion: payload.tv || 0, refreshTokenHash: hashToken(payload.jti) },
    { $set: { refreshTokenHash: hashToken(nextJti) } },
    { new: true },
  ).select('_id name email currentClass isEmailVerified createdAt updatedAt');

  if (!rotated) {
    clearSessionCookies(res);
    throw ApiError.unauthorized('Your session is no longer valid. Please log in again.');
  }

  setSessionCookies(res, accessToken, nextRefreshToken);
  return success(res, 200, 'Session renewed.', { user: rotated.toPublic() });
}

async function me(req, res) {
  return success(res, 200, undefined, { user: req.user });
}

async function resendVerification(req, res) {
  const { email } = req.body;
  const user = await User.findOne({ email }).select('+verificationSentAt');
  const cooldownMs = env.RESEND_COOLDOWN_MINUTES * 60 * 1000;
  if (user && !user.isEmailVerified) {
    const last = user.verificationSentAt ? user.verificationSentAt.getTime() : 0;
    if (Date.now() - last >= cooldownMs) {
      const rawToken = generateOpaqueToken();
      user.emailVerificationTokenHash = hashToken(rawToken);
      user.emailVerificationExpires = new Date(Date.now() + env.verificationTtlMs);
      user.verificationSentAt = new Date();
      await user.save();
      try {
        await sendVerificationEmail(user, rawToken);
      } catch {
        logger.warn('Verification resend could not be delivered');
      }
    }
  }
  return success(res, 200, 'If this account needs verification, a new link has been sent. Check your inbox.');
}

async function forgotPassword(req, res) {
  const { email } = req.body;
  const user = await User.findOne({ email }).select('+passwordResetSentAt');
  const cooldownMs = env.RESEND_COOLDOWN_MINUTES * 60 * 1000;
  if (user) {
    const last = user.passwordResetSentAt ? user.passwordResetSentAt.getTime() : 0;
    if (Date.now() - last >= cooldownMs) {
      const rawToken = generateOpaqueToken();
      user.passwordResetTokenHash = hashToken(rawToken);
      user.passwordResetExpires = new Date(Date.now() + env.passwordResetTtlMs);
      user.passwordResetSentAt = new Date();
      await user.save();
      try {
        await sendPasswordResetEmail(user, rawToken);
      } catch {
        logger.warn('Password reset email could not be delivered');
      }
    }
  }
  return success(res, 200, 'If an account exists for that email, a password reset link has been sent.');
}

async function resetPassword(req, res) {
  const { token, password } = req.body;
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+password +tokenVersion +passwordResetTokenHash +passwordResetExpires');
  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired. Request a new one.');

  user.password = password;
  user.passwordResetTokenHash = null;
  user.passwordResetExpires = null;
  user.passwordResetSentAt = null;
  user.tokenVersion += 1;
  user.refreshTokenHash = null;
  await user.save();
  clearSessionCookies(res);

  return success(res, 200, 'Your password has been reset. Please log in with your new password.');
}

module.exports = { register, verifyEmail, login, logout, refresh, me, resendVerification, forgotPassword, resetPassword };
