const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../utils/token.utils');

/**
 * Protects private routes by validating the Bearer JWT access token,
 * loading the authenticated user, and enforcing account/password checks.
 */
const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : null;

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (error) {
    throw new ApiError(401, 'Invalid or expired access token.');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new ApiError(401, 'User belonging to this token no longer exists.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated.');
  }

  if (user.changedPasswordAfter(decoded.iat)) {
    throw new ApiError(
      401,
      'Password was recently changed. Please log in again.'
    );
  }

  req.user = user;
  next();
});

module.exports = { protect };
