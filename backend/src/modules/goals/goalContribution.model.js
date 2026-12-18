const mongoose = require('mongoose');
const { CONTRIBUTION_TYPES } = require('./goal.constants');

const goalContributionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    goalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Goal',
      required: [true, 'Goal ID is required'],
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Transaction type is required'],
      enum: {
        values: Object.values(CONTRIBUTION_TYPES),
        message: 'Type must be either contribution or withdrawal',
      },
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    balanceBefore: {
      type: Number,
      required: [true, 'Previous balance snapshot is required'],
      min: [0, 'Previous balance cannot be negative'],
    },
    balanceAfter: {
      type: Number,
      required: [true, 'Updated balance snapshot is required'],
      min: [0, 'Updated balance cannot be negative'],
    },
    note: {
      type: String,
      trim: true,
      maxlength: [200, 'Note cannot exceed 200 characters'],
      default: '',
    },
    transactionDate: {
      type: Date,
      required: [true, 'Transaction date is required'],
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

// Fast history lookup per user & goal sorted by most recent transaction
goalContributionSchema.index({ userId: 1, goalId: 1, transactionDate: -1 });
// Fast aggregation by user & contribution/withdrawal type over time
goalContributionSchema.index({ userId: 1, type: 1, transactionDate: -1 });

const GoalContribution = mongoose.model(
  'GoalContribution',
  goalContributionSchema
);

module.exports = GoalContribution;
