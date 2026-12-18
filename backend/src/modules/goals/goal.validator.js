const { body, param, query } = require('express-validator');
const { GOAL_STATUSES } = require('./goal.constants');

const VALID_STATUSES = Object.values(GOAL_STATUSES);

const goalIdValidator = [
  param('id').isMongoId().withMessage('Invalid goal ID'),
];

const goalTypeIdValidator = [
  param('typeId').isMongoId().withMessage('Invalid goal type ID'),
];

const createGoalTypeValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Goal type name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Goal type name must be between 2 and 50 characters'),
];

const updateGoalTypeValidator = [
  param('typeId').isMongoId().withMessage('Invalid goal type ID'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Goal type name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Goal type name must be between 2 and 50 characters'),
];

const createGoalValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Goal name is required')
    .isLength({ min: 2, max: 80 })
    .withMessage('Goal name must be between 2 and 80 characters'),

  body('goalType')
    .trim()
    .notEmpty()
    .withMessage('Goal type is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Goal type must be between 2 and 50 characters'),

  body('targetAmount')
    .exists({ checkNull: true })
    .withMessage('Target amount is required')
    .isFloat({ gt: 0 })
    .withMessage('Target amount must be greater than 0')
    .toFloat(),

  body('currentSavings')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Current savings cannot be negative')
    .toFloat(),

  body('startDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Start date must be a valid date')
    .toDate(),

  body('targetDate')
    .exists({ checkNull: true })
    .withMessage('Target date is required')
    .isISO8601()
    .withMessage('Target date must be a valid date')
    .toDate()
    .custom((value, { req }) => {
      const start = req.body.startDate
        ? new Date(req.body.startDate)
        : new Date();
      if (new Date(value) <= start) {
        throw new Error('Target date must be after the start date');
      }
      return true;
    }),

  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 300 })
    .withMessage('Description cannot exceed 300 characters'),

  body('color')
    .optional()
    .trim()
    .matches(/^#([0-9A-Fa-f]{6})$/)
    .withMessage('Color must be a valid 6-digit hex code (e.g., #10B981)'),

  body('status')
    .optional()
    .trim()
    .toLowerCase()
    .isIn(VALID_STATUSES)
    .withMessage('Invalid goal status'),
];

const getGoalsValidator = [
  query('status')
    .optional({ values: 'falsy' })
    .trim()
    .toLowerCase()
    .isIn(VALID_STATUSES)
    .withMessage('Invalid status filter'),

  query('goalType')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Invalid goal type filter'),

  query('search')
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Search query cannot exceed 80 characters'),

  query('sortBy')
    .optional({ values: 'falsy' })
    .isIn(['targetDate', 'targetAmount', 'currentSavings', 'createdAt'])
    .withMessage('Invalid sortBy field'),
];

const updateGoalValidator = [
  param('id').isMongoId().withMessage('Invalid goal ID'),

  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Goal name cannot be empty')
    .isLength({ min: 2, max: 80 })
    .withMessage('Goal name must be between 2 and 80 characters'),

  body('goalType')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Goal type cannot be empty')
    .isLength({ min: 2, max: 50 })
    .withMessage('Goal type must be between 2 and 50 characters'),

  body('targetAmount')
    .optional()
    .isFloat({ gt: 0 })
    .withMessage('Target amount must be greater than 0')
    .toFloat(),

  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date')
    .toDate(),

  body('targetDate')
    .optional()
    .isISO8601()
    .withMessage('Target date must be a valid date')
    .toDate(),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Description cannot exceed 300 characters'),

  body('color')
    .optional()
    .trim()
    .matches(/^#([0-9A-Fa-f]{6})$/)
    .withMessage('Color must be a valid 6-digit hex code (e.g., #10B981)'),

  body('status')
    .optional()
    .trim()
    .toLowerCase()
    .isIn(VALID_STATUSES)
    .withMessage('Invalid goal status'),
];

const updateGoalStatusValidator = [
  param('id').isMongoId().withMessage('Invalid goal ID'),

  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required')
    .toLowerCase()
    .isIn(VALID_STATUSES)
    .withMessage('Status must be active, completed, paused, or archived'),
];

const goalTransactionValidator = [
  param('id').isMongoId().withMessage('Invalid goal ID'),

  body('amount')
    .exists({ checkNull: true })
    .withMessage('Amount is required')
    .isFloat({ gt: 0 })
    .withMessage('Amount must be greater than 0')
    .toFloat(),

  body('note')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 200 })
    .withMessage('Note cannot exceed 200 characters'),

  body('transactionDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Transaction date must be a valid date')
    .toDate(),
];

const goalHistoryValidator = [
  param('id').isMongoId().withMessage('Invalid goal ID'),

  query('type')
    .optional({ values: 'falsy' })
    .trim()
    .toLowerCase()
    .isIn(['contribution', 'withdrawal'])
    .withMessage('Type filter must be contribution or withdrawal'),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
];

module.exports = {
  goalIdValidator,
  goalTypeIdValidator,
  createGoalTypeValidator,
  updateGoalTypeValidator,
  createGoalValidator,
  getGoalsValidator,
  updateGoalValidator,
  updateGoalStatusValidator,
  goalTransactionValidator,
  goalHistoryValidator,
};
