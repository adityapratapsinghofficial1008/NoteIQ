'use strict';

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true, index: true },
  password: { type: String, required: true, select: false },
  currentClass: { type: String, required: true, trim: true, maxlength: 80 },
  isEmailVerified: { type: Boolean, default: false },
  emailVerificationTokenHash: { type: String, default: null, select: false },
  emailVerificationExpires: { type: Date, default: null, select: false },
  verificationSentAt: { type: Date, default: null, select: false },
  passwordResetTokenHash: { type: String, default: null, select: false },
  passwordResetExpires: { type: Date, default: null, select: false },
  passwordResetSentAt: { type: Date, default: null, select: false },
  tokenVersion: { type: Number, default: 0, select: false },
  refreshTokenHash: { type: String, default: null, select: false },
}, { timestamps: true, collection: 'users' });

userSchema.index(
  { emailVerificationTokenHash: 1, emailVerificationExpires: 1 },
  { unique: true, partialFilterExpression: { emailVerificationTokenHash: { $type: 'string' } } },
);
userSchema.index(
  { passwordResetTokenHash: 1, passwordResetExpires: 1 },
  { unique: true, partialFilterExpression: { passwordResetTokenHash: { $type: 'string' } } },
);

userSchema.pre('save', async function preSave(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  return next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(String(candidate || ''), this.password);
};

userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    currentClass: this.currentClass,
    isEmailVerified: this.isEmailVerified,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('User', userSchema);
