const express = require('express');
const { protect } = require('../../../middlewares/auth.middleware');
const validateRequest = require('../../../middlewares/validate.middleware');
const budgetController = require('../controllers/budget.controller');
const {
  budgetIdValidator,
  alertIdValidator,
  budgetCategoryIdValidator,
  createBudgetCategoryValidator,
  updateBudgetCategoryValidator,
  createBudgetValidator,
  getBudgetsValidator,
  updateBudgetValidator,
  updateBudgetStatusValidator,
} = require('../validators/budget.validator');

const router = express.Router();

// All Budget endpoints require verified JWT authentication
router.use(protect);

// Static endpoints must be registered before /:id
router.get('/progress', budgetController.getBudgetProgress);
router.get('/statistics', budgetController.getBudgetStatistics);
router.get('/category-breakdown', budgetController.getCategoryBreakdown);
router.get('/monthly-comparison', budgetController.getMonthlyComparison);

router.get('/categories', budgetController.getBudgetCategories);
router.post(
  '/categories',
  createBudgetCategoryValidator,
  validateRequest,
  budgetController.createBudgetCategory
);
router.put(
  '/categories/:categoryId',
  updateBudgetCategoryValidator,
  validateRequest,
  budgetController.updateBudgetCategory
);
router.delete(
  '/categories/:categoryId',
  budgetCategoryIdValidator,
  validateRequest,
  budgetController.deleteBudgetCategory
);

router.patch(
  '/alerts/:alertId/read',
  alertIdValidator,
  validateRequest,
  budgetController.markAlertRead
);

router.post(
  '/',
  createBudgetValidator,
  validateRequest,
  budgetController.createBudget
);

router.get(
  '/',
  getBudgetsValidator,
  validateRequest,
  budgetController.getBudgets
);

router.get(
  '/:id',
  budgetIdValidator,
  validateRequest,
  budgetController.getBudgetById
);

router.put(
  '/:id',
  updateBudgetValidator,
  validateRequest,
  budgetController.updateBudget
);

router.patch(
  '/:id/status',
  updateBudgetStatusValidator,
  validateRequest,
  budgetController.updateBudgetStatus
);

router.delete(
  '/:id',
  budgetIdValidator,
  validateRequest,
  budgetController.deleteBudget
);

module.exports = router;
