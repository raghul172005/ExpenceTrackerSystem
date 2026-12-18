const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const {
  generateRandomToken,
  hashToken,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../utils/token.utils');

const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Generates an access token + refresh token pair and persists the hashed
 * refresh token on the user document.
 *
 * @param {import('mongoose').Document} user
 * @returns {Promise<{ accessToken: string, refreshToken: string }>}
 */
async function createSessionTokens(user) {
  const accessToken = generateAccessToken({
    sub: user._id.toString(),
    role: user.role,
  });

  const refreshToken = generateRefreshToken({
    sub: user._id.toString(),
    tokenId: generateRandomToken(16),
  });

  const now = new Date();
  user.refreshTokens = (user.refreshTokens || []).filter(
    (entry) => entry.expiresAt > now
  );
  user.refreshTokens.push({
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  });

  // Cap stored refresh tokens per user to the 5 most recent sessions
  if (user.refreshTokens.length > 5) {
    user.refreshTokens = user.refreshTokens.slice(-5);
  }

  await user.save();

  return { accessToken, refreshToken };
}

/**
 * Registers a new user directly in MongoDB (no 2-step email OTP verification)
 * and issues JWT session tokens so the user is signed in immediately.
 *
 * @param {Object} input
 * @param {string} input.fullName
 * @param {string} input.email
 * @param {string} input.password
 * @returns {Promise<{ user: Object, accessToken: string, refreshToken: string }>}
 */
async function registerUser({ fullName, email, password }) {
  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = new User({
    fullName: fullName.trim(),
    email: normalizedEmail,
    password,
    isEmailVerified: true,
  });

  const { accessToken, refreshToken } = await createSessionTokens(user);

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
  };
}

/**
 * Authenticates an existing user directly with email and password.
 *
 * @param {Object} input
 * @param {string} input.email
 * @param {string} input.password
 * @returns {Promise<{ user: Object, accessToken: string, refreshToken: string }>}
 */
async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+password +refreshTokens'
  );

  if (!user) {
    throw new ApiError(404, 'User does not exist. Please sign up.');
  }

  const isPasswordMatch = await user.comparePassword(password);
  if (!isPasswordMatch) {
    throw new ApiError(401, 'Invalid password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated.');
  }

  const { accessToken, refreshToken } = await createSessionTokens(user);

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
  };
}

/**
 * Rotates a valid refresh token and issues a new JWT access token.
 *
 * @param {string} rawRefreshToken
 * @returns {Promise<{ accessToken: string, refreshToken: string }>}
 */
async function refreshAccessToken(rawRefreshToken) {
  if (!rawRefreshToken) {
    throw new ApiError(401, 'Refresh token is missing.');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'User session is no longer valid.');
  }

  const incomingHash = hashToken(rawRefreshToken);
  const now = new Date();
  const matchedIndex = user.refreshTokens.findIndex(
    (entry) => entry.tokenHash === incomingHash && entry.expiresAt > now
  );

  if (matchedIndex === -1) {
    throw new ApiError(401, 'Refresh token is invalid or revoked.');
  }

  user.refreshTokens.splice(matchedIndex, 1);

  return createSessionTokens(user);
}

/**
 * Invalidates the active refresh token session during logout.
 *
 * @param {string} rawRefreshToken
 */
async function logoutUser(rawRefreshToken) {
  if (!rawRefreshToken) {
    return;
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch {
    return;
  }

  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user) {
    return;
  }

  const tokenHash = hashToken(rawRefreshToken);
  user.refreshTokens = user.refreshTokens.filter(
    (entry) => entry.tokenHash !== tokenHash
  );
  await user.save();
}

module.exports = {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser,
};
