const DEFAULT_GOAL_TYPES = Object.freeze([
  'Emergency Fund',
  'New Laptop',
  'New Bike',
  'House Purchase',
  'Vacation',
  'Education',
  'Wedding',
  'Retirement',
  'Other Goals',
]);

const GOAL_STATUSES = Object.freeze({
  ACTIVE: 'active',
  COMPLETED: 'completed',
  PAUSED: 'paused',
  ARCHIVED: 'archived',
});

const CONTRIBUTION_TYPES = Object.freeze({
  CONTRIBUTION: 'contribution',
  WITHDRAWAL: 'withdrawal',
});

module.exports = {
  DEFAULT_GOAL_TYPES,
  GOAL_STATUSES,
  CONTRIBUTION_TYPES,
};
