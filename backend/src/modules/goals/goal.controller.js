const ApiResponse = require('../../utils/ApiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const goalService = require('./goal.service');

const getGoalTypes = asyncHandler(async (req, res) => {
  const goalTypes = await goalService.getGoalTypes(req.user._id);

  res
    .status(200)
    .json(new ApiResponse(200, 'Goal types retrieved.', { goalTypes }));
});

const createGoalType = asyncHandler(async (req, res) => {
  const goalType = await goalService.createGoalType(
    req.user._id,
    req.body.name
  );

  res
    .status(201)
    .json(new ApiResponse(201, 'Goal type created.', { goalType }));
});

const updateGoalType = asyncHandler(async (req, res) => {
  const goalType = await goalService.updateGoalType(
    req.user._id,
    req.params.typeId,
    req.body.name
  );

  res
    .status(200)
    .json(new ApiResponse(200, 'Goal type updated.', { goalType }));
});

const deleteGoalType = asyncHandler(async (req, res) => {
  const result = await goalService.deleteGoalType(
    req.user._id,
    req.params.typeId
  );

  res
    .status(200)
    .json(new ApiResponse(200, 'Goal type deleted.', result));
});

/**
 * Create a new financial goal.
 * @route POST /api/goals
 */
const createGoal = asyncHandler(async (req, res) => {
  const goal = await goalService.createGoal(req.user._id, req.body);

  res
    .status(201)
    .json(
      new ApiResponse(201, 'Financial goal created successfully.', { goal })
    );
});

/**
 * Get all financial goals for the authenticated user.
 * @route GET /api/goals
 */
const getGoals = asyncHandler(async (req, res) => {
  const result = await goalService.getGoals(req.user._id, req.query);

  res
    .status(200)
    .json(
      new ApiResponse(200, 'Financial goals retrieved successfully.', result)
    );
});

/**
 * Get aggregated statistics for all user goals.
 * @route GET /api/goals/statistics
 */
const getGoalStatistics = asyncHandler(async (req, res) => {
  const stats = await goalService.getGoalStatistics(req.user._id);

  res
    .status(200)
    .json(
      new ApiResponse(200, 'Goal statistics retrieved successfully.', stats)
    );
});

/**
 * Get a single financial goal by ID.
 * @route GET /api/goals/:id
 */
const getGoalById = asyncHandler(async (req, res) => {
  const goal = await goalService.getGoalById(req.user._id, req.params.id);

  res
    .status(200)
    .json(
      new ApiResponse(200, 'Financial goal retrieved successfully.', { goal })
    );
});

/**
 * Update a financial goal by ID.
 * @route PUT /api/goals/:id
 */
const updateGoal = asyncHandler(async (req, res) => {
  const goal = await goalService.updateGoal(
    req.user._id,
    req.params.id,
    req.body
  );

  res
    .status(200)
    .json(
      new ApiResponse(200, 'Financial goal updated successfully.', { goal })
    );
});

/**
 * Update goal status (active, completed, paused, archived).
 * @route PATCH /api/goals/:id/status
 */
const updateGoalStatus = asyncHandler(async (req, res) => {
  const goal = await goalService.updateGoalStatus(
    req.user._id,
    req.params.id,
    req.body.status
  );

  res
    .status(200)
    .json(
      new ApiResponse(200, `Goal marked as ${goal.status}.`, { goal })
    );
});

/**
 * Delete an unused goal or archive it if contribution history exists.
 * @route DELETE /api/goals/:id
 */
const deleteGoal = asyncHandler(async (req, res) => {
  const forceArchive = req.query.archive === 'true';
  const result = await goalService.deleteOrArchiveGoal(
    req.user._id,
    req.params.id,
    forceArchive
  );

  const message =
    result.action === 'archived'
      ? 'Goal archived to preserve contribution history.'
      : 'Financial goal deleted successfully.';

  res.status(200).json(new ApiResponse(200, message, result));
});

/**
 * Add a savings contribution to a goal.
 * @route POST /api/goals/:id/contributions
 */
const addContribution = asyncHandler(async (req, res) => {
  const result = await goalService.addContribution(
    req.user._id,
    req.params.id,
    req.body
  );

  res
    .status(201)
    .json(new ApiResponse(201, 'Savings contribution added.', result));
});

/**
 * Withdraw savings from a goal.
 * @route POST /api/goals/:id/withdrawals
 */
const withdrawSavings = asyncHandler(async (req, res) => {
  const result = await goalService.withdrawSavings(
    req.user._id,
    req.params.id,
    req.body
  );

  res
    .status(201)
    .json(new ApiResponse(201, 'Savings withdrawal completed.', result));
});

/**
 * Get contribution and withdrawal history for a goal.
 * @route GET /api/goals/:id/history
 */
const getGoalHistory = asyncHandler(async (req, res) => {
  const result = await goalService.getGoalHistory(
    req.user._id,
    req.params.id,
    req.query
  );

  res
    .status(200)
    .json(
      new ApiResponse(200, 'Goal history retrieved successfully.', result)
    );
});

module.exports = {
  getGoalTypes,
  createGoalType,
  updateGoalType,
  deleteGoalType,
  createGoal,
  getGoals,
  getGoalStatistics,
  getGoalById,
  updateGoal,
  updateGoalStatus,
  deleteGoal,
  addContribution,
  withdrawSavings,
  getGoalHistory,
};
