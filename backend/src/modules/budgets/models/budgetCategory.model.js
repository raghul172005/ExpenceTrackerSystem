const mongoose = require('mongoose');

const budgetCategorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Budget category name is required'],
      trim: true,
      minlength: [2, 'Category name must be at least 2 characters'],
      maxlength: [60, 'Category name cannot exceed 60 characters'],
    },
    normalizedName: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.normalizedName;
        delete ret.__v;
        return ret;
      },
    },
  }
);

budgetCategorySchema.index({ userId: 1, normalizedName: 1 }, { unique: true });

budgetCategorySchema.pre('validate', function () {
  if (this.name) {
    this.normalizedName = this.name.trim().toLowerCase();
  }
});

const BudgetCategory = mongoose.model('BudgetCategory', budgetCategorySchema);

module.exports = BudgetCategory;
