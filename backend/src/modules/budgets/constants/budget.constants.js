const BUDGET_TYPES = Object.freeze({
  OVERALL: 'overall',
  CATEGORY: 'category',
});

const BUDGET_PERIODS = Object.freeze({
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  CUSTOM: 'custom',
});

const BUDGET_STATUSES = Object.freeze({
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  ARCHIVED: 'archived',
});

// 101 represents "above 100% (Exceeded)" so every threshold is stored numerically
const ALERT_THRESHOLDS = Object.freeze([50, 75, 90, 100, 101]);

const DEFAULT_ALERT_THRESHOLD = 75;

const DEFAULT_BUDGET_CATEGORIES = Object.freeze([
  'Food & Dining',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Healthcare',
  'Education',
  'Rent',
  'Utilities',
  'Travel',
  'Others',
]);

module.exports = {
  BUDGET_TYPES,
  BUDGET_PERIODS,
  BUDGET_STATUSES,
  ALERT_THRESHOLDS,
  DEFAULT_ALERT_THRESHOLD,
  DEFAULT_BUDGET_CATEGORIES,
};
