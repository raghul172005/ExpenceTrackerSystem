const ApiResponse = require('../../../utils/ApiResponse');
const asyncHandler = require('../../../utils/asyncHandler');
const budgetService = require('../services/budget.service');

const getBudgetCategories = asyncHandler(async (req, res) => {
  const categories = await budgetService.getBudgetCategories(req.user._id);

  res
    .status(200)
    .json(
      new ApiResponse(200, 'Budget categories retrieved.', { categories })
    );
});

const createBudgetCategory = asyncHandler(async (req, res) => {
  const category = await budgetService.createBudgetCategory(
    req.user._id,
    req.body.name
  );

  res
    .status(201)
    .json(new ApiResponse(201, 'Budget category created.', { category }));
});

const updateBudgetCategory = asyncHandler(async (req, res) => {
  const category = await budgetService.updateBudgetCategory(
    req.user._id,
    req.params.categoryId,
    req.body.name
  );

  res
    .status(200)
    .json(new ApiResponse(200, 'Budget category updated.', { category }));
});

const deleteBudgetCategory = asyncHandler(async (req, res) => {
  const result = await budgetService.deleteBudgetCategory(
    req.user._id,
    req.params.categoryId
  );

  res
    .status(200)
    .json(new ApiResponse(200, 'Budget category deleted.', result));
});

const createBudget = asyncHandler(async (req, res) => {
  const budget = await budgetService.createBudget(req.user._id, req.body);

  res
    .status(201)
    .json(new ApiResponse(201, 'Budget created successfully.', { budget }));
});

const getBudgets = asyncHandler(async (req, res) => {
  const result = await budgetService.getBudgets(req.user._id, req.query);

  res
    .status(200)
    .json(new ApiResponse(200, 'Budgets retrieved successfully.', result));
});

const getBudgetProgress = asyncHandler(async (req, res) => {
  const progress = await budgetService.getBudgetProgress(req.user._id);

  res
    .status(200)
    .json(
      new ApiResponse(200, 'Budget progress retrieved successfully.', progress)
    );
});

const getBudgetStatistics = asyncHandler(async (req, res) => {
  const stats = await budgetService.getBudgetStatistics(req.user._id);

  res
    .status(200)
    .json(
      new ApiResponse(200, 'Budget statistics retrieved successfully.', stats)
    );
});

const getCategoryBreakdown = asyncHandler(async (req, res) => {
  const breakdown = await budgetService.getCategoryBreakdown(req.user._id);

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        'Category breakdown retrieved successfully.',
        breakdown
      )
    );
});

const getMonthlyComparison = asyncHandler(async (req, res) => {
  const comparison = await budgetService.getMonthlyComparison(req.user._id);

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        'Monthly budget comparison retrieved successfully.',
        comparison
      )
    );
});

const getBudgetById = asyncHandler(async (req, res) => {
  const result = await budgetService.getBudgetById(req.user._id, req.params.id);

  res
    .status(200)
    .json(new ApiResponse(200, 'Budget retrieved successfully.', result));
});

const updateBudget = asyncHandler(async (req, res) => {
  const budget = await budgetService.updateBudget(
    req.user._id,
    req.params.id,
    req.body
  );

  res
    .status(200)
    .json(new ApiResponse(200, 'Budget updated successfully.', { budget }));
});

const updateBudgetStatus = asyncHandler(async (req, res) => {
  const budget = await budgetService.updateBudgetStatus(
    req.user._id,
    req.params.id,
    req.body.status
  );

  res
    .status(200)
    .json(
      new ApiResponse(200, `Budget marked as ${budget.status}.`, { budget })
    );
});

const deleteBudget = asyncHandler(async (req, res) => {
  const forceArchive = req.query.archive === 'true';
  const result = await budgetService.deleteOrArchiveBudget(
    req.user._id,
    req.params.id,
    forceArchive
  );

  const message =
    result.action === 'archived'
      ? 'Budget archived to preserve alert history.'
      : 'Budget deleted successfully.';

  res.status(200).json(new ApiResponse(200, message, result));
});

const markAlertRead = asyncHandler(async (req, res) => {
  const alert = await budgetService.markAlertRead(
    req.user._id,
    req.params.alertId
  );

  res
    .status(200)
    .json(new ApiResponse(200, 'Alert marked as read.', { alert }));
});

module.exports = {
  getBudgetCategories,
  createBudgetCategory,
  updateBudgetCategory,
  deleteBudgetCategory,
  createBudget,
  getBudgets,
  getBudgetProgress,
  getBudgetStatistics,
  getCategoryBreakdown,
  getMonthlyComparison,
  getBudgetById,
  updateBudget,
  updateBudgetStatus,
  deleteBudget,
  markAlertRead,
};
