const mongoose = require('mongoose');
const { ALERT_THRESHOLDS } = require('../constants/budget.constants');

const budgetAlertSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    budgetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Budget',
      required: [true, 'Budget ID is required'],
      index: true,
    },
    threshold: {
      type: Number,
      required: [true, 'Alert threshold is required'],
      enum: {
        values: ALERT_THRESHOLDS,
        message: 'Threshold must be 50, 75, 90, 100, or 101 (exceeded)',
      },
    },
    utilizationPercentage: {
      type: Number,
      required: true,
      min: 0,
    },
    spentAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    budgetAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    triggeredAt: {
      type: Date,
      default: Date.now,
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

// Prevent duplicate alerts for the same budget and threshold level
budgetAlertSchema.index(
  { userId: 1, budgetId: 1, threshold: 1 },
  { unique: true }
);

const BudgetAlert = mongoose.model('BudgetAlert', budgetAlertSchema);

module.exports = BudgetAlert;
