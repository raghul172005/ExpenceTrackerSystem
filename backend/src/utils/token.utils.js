const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

/**
 * Generates a cryptographically secure random hex token.
 * Used for password reset links and refresh token identifiers.
 *
 * @param {number} [byteLength=32] - Number of random bytes
 * @returns {string} Hex-encoded raw token
 */
function generateRandomToken(byteLength = 32) {
  return crypto.randomBytes(byteLength).toString('hex');
}

/**
 * Generates a cryptographically secure numeric OTP (default 6 digits).
 *
 * @param {number} [digits=6] - Number of digits
 * @returns {string} Numeric OTP string
 */
function generateOtp(digits = 6) {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return crypto.randomInt(min, max).toString();
}

/**
 * Hashes a raw token or OTP using SHA-256 so plain secrets are never stored in MongoDB.
 *
 * @param {string} rawValue - Plain token or OTP
 * @returns {string} SHA-256 hex digest
 */
function hashToken(rawValue) {
  return crypto.createHash('sha256').update(String(rawValue)).digest('hex');
}

/**
 * Signs a short-lived JWT access token.
 *
 * @param {Object} payload - Token claims (e.g., { sub: userId, role })
 * @returns {string} Signed JWT access token
 */
function generateAccessToken(payload) {
  return jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn,
  });
}

/**
 * Signs a longer-lived JWT refresh token.
 *
 * @param {Object} payload - Token claims (e.g., { sub: userId, tokenId })
 * @returns {string} Signed JWT refresh token
 */
function generateRefreshToken(payload) {
  return jwt.sign(payload, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpiresIn,
  });
}

/**
 * Verifies a JWT access token and returns its decoded payload.
 *
 * @param {string} token - JWT access token
 * @returns {Object} Decoded payload
 */
function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtAccessSecret);
}

/**
 * Verifies a JWT refresh token and returns its decoded payload.
 *
 * @param {string} token - JWT refresh token
 * @returns {Object} Decoded payload
 */
function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwtRefreshSecret);
}

module.exports = {
  generateRandomToken,
  generateOtp,
  hashToken,
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
