const { body, param, query } = require('express-validator');
const {
  BUDGET_TYPES,
  BUDGET_PERIODS,
  BUDGET_STATUSES,
} = require('../constants/budget.constants');

const VALID_TYPES = Object.values(BUDGET_TYPES);
const VALID_PERIODS = Object.values(BUDGET_PERIODS);
const VALID_STATUSES = Object.values(BUDGET_STATUSES);

const budgetIdValidator = [
  param('id').isMongoId().withMessage('Invalid budget ID'),
];

const alertIdValidator = [
  param('alertId').isMongoId().withMessage('Invalid alert ID'),
];

const budgetCategoryIdValidator = [
  param('categoryId').isMongoId().withMessage('Invalid budget category ID'),
];

const createBudgetCategoryValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Category name is required')
    .isLength({ min: 2, max: 60 })
    .withMessage('Category name must be between 2 and 60 characters'),
];

const updateBudgetCategoryValidator = [
  param('categoryId').isMongoId().withMessage('Invalid budget category ID'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Category name is required')
    .isLength({ min: 2, max: 60 })
    .withMessage('Category name must be between 2 and 60 characters'),
];

const createBudgetValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Budget name is required')
    .isLength({ min: 2, max: 80 })
    .withMessage('Budget name must be between 2 and 80 characters'),

  body('type')
    .trim()
    .notEmpty()
    .withMessage('Budget type is required')
    .toLowerCase()
    .isIn(VALID_TYPES)
    .withMessage('Budget type must be either overall or category'),

  body('categoryId')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Invalid category ID'),

  body('categoryName')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('Category name must be between 2 and 60 characters'),

  body('amount')
    .exists({ checkNull: true })
    .withMessage('Budget amount is required')
    .isFloat({ gt: 0 })
    .withMessage('Budget amount must be greater than 0')
    .toFloat(),

  body('period')
    .trim()
    .notEmpty()
    .withMessage('Budget period is required')
    .toLowerCase()
    .isIn(VALID_PERIODS)
    .withMessage('Budget period must be weekly, monthly, or custom'),

  body('startDate')
    .exists({ checkNull: true })
    .withMessage('Start date is required')
    .isISO8601()
    .withMessage('Start date must be a valid date')
    .toDate(),

  body('endDate')
    .exists({ checkNull: true })
    .withMessage('End date is required')
    .isISO8601()
    .withMessage('End date must be a valid date')
    .toDate()
    .custom((value, { req }) => {
      if (req.body.startDate && new Date(value) < new Date(req.body.startDate)) {
        throw new Error('End date must be on or after start date');
      }
      return true;
    }),

  body('alertThreshold')
    .optional()
    .isFloat({ min: 1, max: 100 })
    .withMessage('Alert threshold must be between 1 and 100')
    .toFloat(),

  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 300 })
    .withMessage('Description cannot exceed 300 characters'),

  body('status')
    .optional()
    .trim()
    .toLowerCase()
    .isIn(VALID_STATUSES)
    .withMessage('Invalid budget status'),
];

const getBudgetsValidator = [
  query('type')
    .optional({ values: 'falsy' })
    .trim()
    .toLowerCase()
    .isIn(VALID_TYPES)
    .withMessage('Invalid budget type filter'),

  query('period')
    .optional({ values: 'falsy' })
    .trim()
    .toLowerCase()
    .isIn(VALID_PERIODS)
    .withMessage('Invalid budget period filter'),

  query('status')
    .optional({ values: 'falsy' })
    .trim()
    .toLowerCase()
    .isIn(VALID_STATUSES)
    .withMessage('Invalid status filter'),

  query('history')
    .optional({ values: 'falsy' })
    .isIn(['true', 'false'])
    .withMessage('history filter must be true or false'),

  query('search')
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Search query cannot exceed 80 characters'),
];

const updateBudgetValidator = [
  param('id').isMongoId().withMessage('Invalid budget ID'),

  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Budget name cannot be empty')
    .isLength({ min: 2, max: 80 })
    .withMessage('Budget name must be between 2 and 80 characters'),

  body('type')
    .optional()
    .trim()
    .toLowerCase()
    .isIn(VALID_TYPES)
    .withMessage('Budget type must be either overall or category'),

  body('categoryId')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Invalid category ID'),

  body('categoryName')
    .optional()
    .trim()
    .isLength({ max: 60 })
    .withMessage('Category name cannot exceed 60 characters'),

  body('amount')
    .optional()
    .isFloat({ gt: 0 })
    .withMessage('Budget amount must be greater than 0')
    .toFloat(),

  body('period')
    .optional()
    .trim()
    .toLowerCase()
    .isIn(VALID_PERIODS)
    .withMessage('Budget period must be weekly, monthly, or custom'),

  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date')
    .toDate(),

  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date')
    .toDate(),

  body('alertThreshold')
    .optional()
    .isFloat({ min: 1, max: 100 })
    .withMessage('Alert threshold must be between 1 and 100')
    .toFloat(),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Description cannot exceed 300 characters'),

  body('status')
    .optional()
    .trim()
    .toLowerCase()
    .isIn(VALID_STATUSES)
    .withMessage('Invalid budget status'),
];

const updateBudgetStatusValidator = [
  param('id').isMongoId().withMessage('Invalid budget ID'),

  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required')
    .toLowerCase()
    .isIn(VALID_STATUSES)
    .withMessage('Status must be active, inactive, or archived'),
];

module.exports = {
  budgetIdValidator,
  alertIdValidator,
  budgetCategoryIdValidator,
  createBudgetCategoryValidator,
  updateBudgetCategoryValidator,
  createBudgetValidator,
  getBudgetsValidator,
  updateBudgetValidator,
  updateBudgetStatusValidator,
};
