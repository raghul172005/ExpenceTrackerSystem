const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { env } = require('../config/env');
const {
  generateRandomToken,
  generateOtp,
  hashToken,
} = require('../utils/token.utils');

const refreshTokenSchema = new mongoose.Schema(
  {
    tokenHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    emailVerificationTokenHash: {
      type: String,
      select: false,
    },
    emailVerificationExpires: {
      type: Date,
      select: false,
    },
    emailVerificationAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    passwordChangedAt: {
      type: Date,
    },
    refreshTokens: {
      type: [refreshTokenSchema],
      default: [],
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.emailVerificationTokenHash;
        delete ret.emailVerificationExpires;
        delete ret.emailVerificationAttempts;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpires;
        delete ret.refreshTokens;
        delete ret.__v;
        return ret;
      },
    },
  }
);

/**
 * Automatically hashes the password before saving when it is newly set or modified.
 * Also updates passwordChangedAt so previously issued JWTs can be invalidated.
 */
userSchema.pre('save', async function () {
  if (!this.isModified('password') || this.$locals?.skipPasswordHash) {
    return;
  }

  this.password = await bcrypt.hash(this.password, env.bcryptSaltRounds);

  if (!this.isNew) {
    // Subtract 1 second so tokens minted right after saving remain valid
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
});

/**
 * Compares a plain-text password against the user's stored bcrypt hash.
 *
 * @param {string} candidatePassword - Plain-text password from request
 * @returns {Promise<boolean>} True if passwords match
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Checks whether the password was changed after a given JWT issued-at timestamp.
 *
 * @param {number} jwtIssuedAtSeconds - JWT `iat` claim in Unix seconds
 * @returns {boolean} True if token was issued before the last password change
 */
userSchema.methods.changedPasswordAfter = function (jwtIssuedAtSeconds) {
  if (!this.passwordChangedAt) {
    return false;
  }

  const changedTimestampSeconds = Math.floor(
    this.passwordChangedAt.getTime() / 1000
  );
  return jwtIssuedAtSeconds < changedTimestampSeconds;
};

/**
 * Generates a 6-digit email verification OTP, stores its SHA-256 hash and
 * 10-minute expiration on the user document, and returns the raw OTP.
 *
 * @returns {string} 6-digit OTP
 */
userSchema.methods.createEmailVerificationOtp = function () {
  const otp = generateOtp(6);
  this.emailVerificationTokenHash = hashToken(otp);
  this.emailVerificationExpires = new Date(Date.now() + 10 * 60 * 1000);
  this.emailVerificationAttempts = 0;
  return otp;
};

/**
 * Generates a password reset token, stores its SHA-256 hash and 15-minute
 * expiration on the user document, and returns the raw token for the reset link.
 *
 * @returns {string} Raw password reset token
 */
userSchema.methods.createPasswordResetToken = function () {
  const rawToken = generateRandomToken();
  this.passwordResetTokenHash = hashToken(rawToken);
  this.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
  return rawToken;
};

const User = mongoose.model('User', userSchema);

module.exports = User;
