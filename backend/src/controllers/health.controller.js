const mongoose = require('mongoose');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Returns server and MongoDB connection health status.
 * @route GET /api/v1/health
 */
const getHealthStatus = asyncHandler(async (req, res) => {
  const readyState = mongoose.connection.readyState;

  res.status(200).json(
    new ApiResponse(200, 'Server is running', {
      status: 'ok',
      database: DB_STATES[readyState] || 'unknown',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    })
  );
});

module.exports = { getHealthStatus };
