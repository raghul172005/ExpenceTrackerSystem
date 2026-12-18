const mongoose = require('mongoose');
const { GOAL_STATUSES } = require('./goal.constants');

/**
 * Calculates remaining months between a reference date and a target date.
 * Returns at least 1 month when targetDate is in the current month or past.
 *
 * @param {Date} fromDate
 * @param {Date} targetDate
 * @returns {number}
 */
function calculateMonthsRemaining(fromDate, targetDate) {
  const start = new Date(fromDate);
  const end = new Date(targetDate);

  const yearDiff = end.getUTCFullYear() - start.getUTCFullYear();
  const monthDiff = end.getUTCMonth() - start.getUTCMonth();
  let totalMonths = yearDiff * 12 + monthDiff;

  if (end.getUTCDate() > start.getUTCDate()) {
    totalMonths += 1;
  }

  return Math.max(1, totalMonths);
}

const goalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Goal name is required'],
      trim: true,
      minlength: [2, 'Goal name must be at least 2 characters'],
      maxlength: [80, 'Goal name cannot exceed 80 characters'],
    },
    goalType: {
      type: String,
      required: [true, 'Goal type is required'],
      trim: true,
      minlength: [2, 'Goal type must be at least 2 characters'],
      maxlength: [50, 'Goal type cannot exceed 50 characters'],
    },
    targetAmount: {
      type: Number,
      required: [true, 'Target amount is required'],
      min: [1, 'Target amount must be greater than 0'],
    },
    currentSavings: {
      type: Number,
      default: 0,
      min: [0, 'Current savings cannot be negative'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
      default: Date.now,
    },
    targetDate: {
      type: Date,
      required: [true, 'Target date is required'],
      validate: {
        validator(value) {
          if (!this.startDate || !value) return true;
          return new Date(value) > new Date(this.startDate);
        },
        message: 'Target date must be after the start date',
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: '',
    },
    color: {
      type: String,
      required: [true, 'Goal color is required'],
      trim: true,
      match: [
        /^#([0-9A-Fa-f]{6})$/,
        'Color must be a valid 6-digit hex code (e.g., #10B981)',
      ],
      default: '#10B981',
    },
    status: {
      type: String,
      enum: {
        values: Object.values(GOAL_STATUSES),
        message: 'Status must be active, completed, paused, or archived',
      },
      default: GOAL_STATUSES.ACTIVE,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        delete ret.__v;
        delete ret.id;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

// Compound indexes for user-scoped queries, status filtering, and deadline sorting
goalSchema.index({ userId: 1, status: 1, targetDate: 1 });
goalSchema.index({ userId: 1, goalType: 1 });

/**
 * Percentage of targetAmount saved so far, capped at 100%.
 */
goalSchema.virtual('progressPercentage').get(function () {
  if (!this.targetAmount || this.targetAmount <= 0) return 0;
  const pct = (this.currentSavings / this.targetAmount) * 100;
  return Math.min(100, Math.round(pct * 100) / 100);
});

/**
 * Remaining amount required to reach targetAmount (never negative).
 */
goalSchema.virtual('remainingAmount').get(function () {
  const remaining = (this.targetAmount || 0) - (this.currentSavings || 0);
  return Math.max(0, Math.round(remaining * 100) / 100);
});

/**
 * Estimated monthly savings needed from today (or startDate if in the future)
 * until targetDate to complete the goal on time.
 */
goalSchema.virtual('requiredMonthlySavings').get(function () {
  const remaining = Math.max(
    0,
    (this.targetAmount || 0) - (this.currentSavings || 0)
  );
  if (remaining === 0 || this.status === GOAL_STATUSES.COMPLETED) {
    return 0;
  }

  const now = new Date();
  const referenceDate =
    this.startDate && new Date(this.startDate) > now
      ? new Date(this.startDate)
      : now;

  const monthsLeft = calculateMonthsRemaining(referenceDate, this.targetDate);
  return Math.round((remaining / monthsLeft) * 100) / 100;
});

const Goal = mongoose.model('Goal', goalSchema);

module.exports = Goal;
