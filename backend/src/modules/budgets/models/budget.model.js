const mongoose = require('mongoose');
const {
  BUDGET_TYPES,
  BUDGET_PERIODS,
  BUDGET_STATUSES,
  DEFAULT_ALERT_THRESHOLD,
} = require('../constants/budget.constants');

/**
 * Normalizes a Date to UTC start of day (00:00:00.000Z).
 * @param {Date | string} value
 * @returns {Date}
 */
function toUtcStartOfDay(value) {
  const d = new Date(value);
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0)
  );
}

/**
 * Normalizes a Date to UTC end of day (23:59:59.999Z).
 * @param {Date | string} value
 * @returns {Date}
 */
function toUtcEndOfDay(value) {
  const d = new Date(value);
  return new Date(
    Date.UTC(
      d.getUTCFullYear(),
      d.getUTCMonth(),
      d.getUTCDate(),
      23,
      59,
      59,
      999
    )
  );
}

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Budget name is required'],
      trim: true,
      minlength: [2, 'Budget name must be at least 2 characters'],
      maxlength: [80, 'Budget name cannot exceed 80 characters'],
    },
    type: {
      type: String,
      required: [true, 'Budget type is required'],
      enum: {
        values: Object.values(BUDGET_TYPES),
        message: 'Budget type must be either overall or category',
      },
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    categoryName: {
      type: String,
      trim: true,
      maxlength: [60, 'Category name cannot exceed 60 characters'],
      default: '',
    },
    amount: {
      type: Number,
      required: [true, 'Budget amount is required'],
      min: [1, 'Budget amount must be greater than 0'],
    },
    period: {
      type: String,
      required: [true, 'Budget period is required'],
      enum: {
        values: Object.values(BUDGET_PERIODS),
        message: 'Budget period must be weekly, monthly, or custom',
      },
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
      validate: {
        validator(value) {
          if (!this.startDate || !value) return true;
          return new Date(value) > new Date(this.startDate);
        },
        message: 'End date must be after start date',
      },
    },
    alertThreshold: {
      type: Number,
      min: [1, 'Alert threshold must be at least 1%'],
      max: [100, 'Alert threshold cannot exceed 100%'],
      default: DEFAULT_ALERT_THRESHOLD,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: Object.values(BUDGET_STATUSES),
        message: 'Status must be active, inactive, or archived',
      },
      default: BUDGET_STATUSES.ACTIVE,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound indexes for overlap validation, user filtering, and category lookups
budgetSchema.index({ userId: 1, status: 1, startDate: 1, endDate: 1 });
budgetSchema.index({ userId: 1, type: 1, categoryId: 1 });

/**
 * Normalizes UTC period boundaries and enforces category/overall consistency
 * before validation runs.
 */
budgetSchema.pre('validate', function () {
  if (this.startDate && !Number.isNaN(new Date(this.startDate).getTime())) {
    this.startDate = toUtcStartOfDay(this.startDate);
  }
  if (this.endDate && !Number.isNaN(new Date(this.endDate).getTime())) {
    this.endDate = toUtcEndOfDay(this.endDate);
  }

  if (this.type === BUDGET_TYPES.OVERALL) {
    this.categoryId = null;
    this.categoryName = '';
  } else if (
    this.type === BUDGET_TYPES.CATEGORY &&
    !this.categoryId &&
    !this.categoryName
  ) {
    this.invalidate(
      'categoryId',
      'Category ID or category name is required for a category budget'
    );
  }
});

const Budget = mongoose.model('Budget', budgetSchema);

module.exports = Budget;
module.exports.toUtcStartOfDay = toUtcStartOfDay;
module.exports.toUtcEndOfDay = toUtcEndOfDay;
