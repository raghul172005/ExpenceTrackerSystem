const mongoose = require('mongoose');

const goalTypeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Goal type name is required'],
      trim: true,
      minlength: [2, 'Goal type name must be at least 2 characters'],
      maxlength: [50, 'Goal type name cannot exceed 50 characters'],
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

goalTypeSchema.index({ userId: 1, normalizedName: 1 }, { unique: true });

goalTypeSchema.pre('validate', function () {
  if (this.name) {
    this.normalizedName = this.name.trim().toLowerCase();
  }
});

const GoalType = mongoose.model('GoalType', goalTypeSchema);

module.exports = GoalType;
