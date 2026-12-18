const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');
const { env } = require('../config/env');

const REFRESH_COOKIE_NAME = 'refreshToken';

function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

/**
 * Registers a new user account directly and logs them in.
 * @route POST /api/v1/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body;
  const { user, accessToken, refreshToken } = await authService.registerUser({
    fullName,
    email,
    password,
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

  res.status(201).json(
    new ApiResponse(201, 'Account created successfully.', {
      user,
      accessToken,
    })
  );
});

/**
 * Authenticates a user with email and password and issues JWT + refresh cookie.
 * @route POST /api/v1/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, accessToken, refreshToken } = await authService.loginUser({
    email,
    password,
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

  res.status(200).json(
    new ApiResponse(200, 'Login successful.', {
      user,
      accessToken,
    })
  );
});

/**
 * Rotates the refresh token cookie and returns a new access token.
 * @route POST /api/v1/auth/refresh-token
 */
const refreshToken = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  const { accessToken, refreshToken: rotatedToken } =
    await authService.refreshAccessToken(incomingToken);

  res.cookie(REFRESH_COOKIE_NAME, rotatedToken, getRefreshCookieOptions());

  res
    .status(200)
    .json(new ApiResponse(200, 'Token refreshed.', { accessToken }));
});

/**
 * Logs out the current user by revoking their refresh token and clearing cookie.
 * @route POST /api/v1/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  await authService.logoutUser(incomingToken);

  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
  });

  res.status(200).json(new ApiResponse(200, 'Logged out successfully.'));
});

/**
 * Returns the currently authenticated user's profile.
 * @route GET /api/v1/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(
    new ApiResponse(200, 'Authenticated user retrieved.', {
      user: req.user.toJSON(),
    })
  );
});

module.exports = {
  register,
  login,
  refreshToken,
  logout,
  getMe,
};
