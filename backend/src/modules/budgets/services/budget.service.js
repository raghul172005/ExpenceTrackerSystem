const mongoose = require('mongoose');
const Budget = require('../models/budget.model');
const { toUtcStartOfDay, toUtcEndOfDay } = require('../models/budget.model');
const BudgetAlert = require('../models/budgetAlert.model');
const BudgetCategory = require('../models/budgetCategory.model');
const ApiError = require('../../../utils/ApiError');
const {
  BUDGET_TYPES,
  BUDGET_STATUSES,
  ALERT_THRESHOLDS,
  DEFAULT_BUDGET_CATEGORIES,
} = require('../constants/budget.constants');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function roundMoney(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}

/**
 * Prevents overlapping active budgets of the same scope (overall vs same category)
 * for the same user and date window.
 */
async function ensureNoOverlappingBudget({
  userId,
  type,
  categoryId,
  categoryName,
  startDate,
  endDate,
  excludeBudgetId = null,
}) {
  const filter = {
    userId,
    type,
    status: BUDGET_STATUSES.ACTIVE,
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  };

  if (excludeBudgetId) {
    filter._id = { $ne: excludeBudgetId };
  }

  if (type === BUDGET_TYPES.CATEGORY) {
    if (categoryId) {
      filter.categoryId = categoryId;
    } else if (categoryName) {
      filter.categoryName = new RegExp(
        `^${escapeRegex(categoryName.trim())}$`,
        'i'
      );
    }
  }

  const conflict = await Budget.findOne(filter);
  if (conflict) {
    const scopeLabel =
      type === BUDGET_TYPES.OVERALL
        ? 'overall budget'
        : `category budget for "${conflict.categoryName || 'this category'}"`;
    throw new ApiError(
      409,
      `An active ${scopeLabel} ("${conflict.name}") already overlaps this date range.`
    );
  }
}

/**
 * Aggregates expense-only spending from the Transactions collection (when available)
 * for a single budget's [startDate, endDate] window. Income transactions are excluded.
 */
async function computeSpentForBudget(userId, budget) {
  const TransactionModel = mongoose.connection.models.Transaction;
  if (!TransactionModel) {
    return 0;
  }

  const matchStage = {
    userId: new mongoose.Types.ObjectId(userId),
    type: 'expense',
    date: {
      $gte: new Date(budget.startDate),
      $lte: new Date(budget.endDate),
    },
  };

  if (budget.type === BUDGET_TYPES.CATEGORY && budget.categoryId) {
    matchStage.categoryId = new mongoose.Types.ObjectId(budget.categoryId);
  }

  const [agg] = await TransactionModel.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalSpent: { $sum: '$amount' },
      },
    },
  ]);

  return agg ? roundMoney(agg.totalSpent) : 0;
}

/**
 * Calculates remaining amount, utilization percentage, and exceeded status for a budget.
 */
async function attachProgressMetrics(userId, budgetDoc) {
  const json =
    typeof budgetDoc.toJSON === 'function' ? budgetDoc.toJSON() : budgetDoc;
  const spentAmount = await computeSpentForBudget(userId, json);
  const amount = roundMoney(json.amount);
  const remainingAmount = Math.max(0, roundMoney(amount - spentAmount));
  const utilizationPercentage =
    amount > 0 ? roundMoney((spentAmount / amount) * 100) : 0;
  const isExceeded = spentAmount > amount;
  const exceededBy = isExceeded ? roundMoney(spentAmount - amount) : 0;

  return {
    ...json,
    spentAmount,
    remainingAmount,
    utilizationPercentage,
    isExceeded,
    exceededBy,
  };
}

/**
 * Evaluates reached thresholds (50%, 75%, 90%, 100%, >100%) and inserts
 * deduplicated alerts using unique index (userId, budgetId, threshold).
 */
async function syncBudgetAlerts(userId, enrichedBudget) {
  if (enrichedBudget.status !== BUDGET_STATUSES.ACTIVE) {
    return;
  }

  const pct = enrichedBudget.utilizationPercentage;
  const minThreshold = Math.min(50, enrichedBudget.alertThreshold || 75);
  const triggered = [];

  for (const t of ALERT_THRESHOLDS) {
    if (t === 101 && pct > 100) {
      triggered.push(101);
    } else if (t <= 100 && pct >= t && t >= minThreshold) {
      triggered.push(t);
    }
  }

  if (
    enrichedBudget.alertThreshold &&
    !ALERT_THRESHOLDS.includes(enrichedBudget.alertThreshold) &&
    pct >= enrichedBudget.alertThreshold
  ) {
    // Also honor custom threshold by mapping to nearest standard alert if needed
  }

  if (triggered.length === 0) {
    return;
  }

  const operations = triggered.map((threshold) => {
    const label =
      threshold === 101
        ? `Budget "${enrichedBudget.name}" exceeded 100% (${enrichedBudget.utilizationPercentage}% used).`
        : `Budget "${enrichedBudget.name}" reached ${threshold}% utilization (${enrichedBudget.utilizationPercentage}% used).`;

    return {
      updateOne: {
        filter: {
          userId,
          budgetId: enrichedBudget._id,
          threshold,
        },
        update: {
          $setOnInsert: {
            userId,
            budgetId: enrichedBudget._id,
            threshold,
            utilizationPercentage: enrichedBudget.utilizationPercentage,
            spentAmount: enrichedBudget.spentAmount,
            budgetAmount: enrichedBudget.amount,
            message: label,
            isRead: false,
            triggeredAt: new Date(),
          },
        },
        upsert: true,
      },
    };
  });

  await BudgetAlert.bulkWrite(operations, { ordered: false });
}

/**
 * Ensures a user has starter budget categories initialized idempotently.
 */
async function ensureUserHasBudgetCategories(userId) {
  const existingCount = await BudgetCategory.countDocuments({ userId });
  if (existingCount > 0) return;

  const operations = DEFAULT_BUDGET_CATEGORIES.map((name) => {
    const normalizedName = name.trim().toLowerCase();
    return {
      updateOne: {
        filter: { userId, normalizedName },
        update: {
          $setOnInsert: {
            userId,
            name,
            normalizedName,
            isDefault: true,
          },
        },
        upsert: true,
      },
    };
  });

  await BudgetCategory.bulkWrite(operations, { ordered: false });
}

/**
 * Lists all budget categories owned by the authenticated user.
 */
async function getBudgetCategories(userId) {
  await ensureUserHasBudgetCategories(userId);
  const categories = await BudgetCategory.find({ userId }).sort({
    isDefault: -1,
    name: 1,
  });
  return categories.map((c) => c.toJSON());
}

/**
 * Creates a custom budget category for the authenticated user.
 */
async function createBudgetCategory(userId, name) {
  await ensureUserHasBudgetCategories(userId);
  const trimmedName = name.trim();
  const normalizedName = trimmedName.toLowerCase();

  const duplicate = await BudgetCategory.findOne({ userId, normalizedName });
  if (duplicate) {
    throw new ApiError(
      409,
      `Budget category "${trimmedName}" already exists.`
    );
  }

  const created = await BudgetCategory.create({
    userId,
    name: trimmedName,
    normalizedName,
    isDefault: false,
  });

  return created.toJSON();
}

/**
 * Renames a user's budget category and syncs existing budgets using the old name.
 */
async function updateBudgetCategory(userId, categoryId, name) {
  const catDoc = await BudgetCategory.findOne({ _id: categoryId, userId });
  if (!catDoc) {
    throw new ApiError(404, 'Budget category not found.');
  }

  const trimmedName = name.trim();
  const normalizedName = trimmedName.toLowerCase();

  const duplicate = await BudgetCategory.findOne({
    userId,
    normalizedName,
    _id: { $ne: catDoc._id },
  });
  if (duplicate) {
    throw new ApiError(
      409,
      `Budget category "${trimmedName}" already exists.`
    );
  }

  const previousName = catDoc.name;
  catDoc.name = trimmedName;
  catDoc.normalizedName = normalizedName;
  await catDoc.save();

  if (previousName !== trimmedName) {
    await Budget.updateMany(
      {
        userId,
        type: BUDGET_TYPES.CATEGORY,
        $or: [{ categoryId: catDoc._id }, { categoryName: previousName }],
      },
      { $set: { categoryName: trimmedName } }
    );
  }

  return catDoc.toJSON();
}

/**
 * Deletes a budget category if no existing budgets depend on it.
 */
async function deleteBudgetCategory(userId, categoryId) {
  const catDoc = await BudgetCategory.findOne({ _id: categoryId, userId });
  if (!catDoc) {
    throw new ApiError(404, 'Budget category not found.');
  }

  const inUseCount = await Budget.countDocuments({
    userId,
    type: BUDGET_TYPES.CATEGORY,
    $or: [
      { categoryId: catDoc._id },
      {
        categoryName: new RegExp(`^${escapeRegex(catDoc.name)}$`, 'i'),
      },
    ],
  });

  if (inUseCount > 0) {
    throw new ApiError(
      400,
      `Cannot delete "${catDoc.name}" because ${inUseCount} budget(s) currently use it.`
    );
  }

  await BudgetCategory.deleteOne({ _id: catDoc._id, userId });
  return { deletedId: catDoc._id.toString() };
}

/**
 * Creates a new budget after validating dates, category requirements, and overlap rules.
 */
async function createBudget(userId, data) {
  const startDate = toUtcStartOfDay(data.startDate);
  const endDate = toUtcEndOfDay(data.endDate);

  if (endDate <= startDate) {
    throw new ApiError(400, 'End date must be on or after start date.');
  }

  const type = data.type.toLowerCase();
  if (type === BUDGET_TYPES.CATEGORY && !data.categoryId && !data.categoryName) {
    throw new ApiError(
      400,
      'Please provide a category name or category ID for a category budget.'
    );
  }

  let resolvedCategoryId =
    type === BUDGET_TYPES.CATEGORY ? data.categoryId || null : null;
  let resolvedCategoryName =
    type === BUDGET_TYPES.CATEGORY ? (data.categoryName || '').trim() : '';

  if (type === BUDGET_TYPES.CATEGORY && !resolvedCategoryId && resolvedCategoryName) {
    const matchedCat = await BudgetCategory.findOne({
      userId,
      normalizedName: resolvedCategoryName.toLowerCase(),
    });
    if (matchedCat) {
      resolvedCategoryId = matchedCat._id;
      resolvedCategoryName = matchedCat.name;
    }
  }

  const status = data.status || BUDGET_STATUSES.ACTIVE;
  if (status === BUDGET_STATUSES.ACTIVE) {
    await ensureNoOverlappingBudget({
      userId,
      type,
      categoryId: resolvedCategoryId,
      categoryName: resolvedCategoryName,
      startDate,
      endDate,
    });
  }

  const created = await Budget.create({
    userId,
    name: data.name.trim(),
    type,
    categoryId: resolvedCategoryId,
    categoryName: resolvedCategoryName,
    amount: roundMoney(data.amount),
    period: data.period.toLowerCase(),
    startDate,
    endDate,
    alertThreshold: data.alertThreshold || 75,
    description: data.description ? data.description.trim() : '',
    status,
  });

  const enriched = await attachProgressMetrics(userId, created);
  await syncBudgetAlerts(userId, enriched);
  return enriched;
}

/**
 * Lists user budgets with filtering, search, history mode, progress metrics, and summary.
 */
async function getBudgets(userId, query = {}) {
  const filter = { userId };

  if (query.type) {
    filter.type = query.type;
  }

  if (query.period) {
    filter.period = query.period;
  }

  if (query.history === 'true') {
    const now = new Date();
    filter.$or = [
      { status: { $in: [BUDGET_STATUSES.INACTIVE, BUDGET_STATUSES.ARCHIVED] } },
      { endDate: { $lt: now } },
    ];
  } else if (query.status) {
    filter.status = query.status;
  }

  if (query.search) {
    filter.name = { $regex: escapeRegex(query.search.trim()), $options: 'i' };
  }

  const [budgetDocs, allActiveDocs, unreadAlerts] = await Promise.all([
    Budget.find(filter).sort({ status: 1, startDate: -1, createdAt: -1 }),
    Budget.find({ userId, status: BUDGET_STATUSES.ACTIVE }),
    BudgetAlert.find({ userId })
      .sort({ triggeredAt: -1 })
      .limit(20)
      .populate('budgetId', 'name type period'),
  ]);

  const enrichedBudgets = await Promise.all(
    budgetDocs.map((b) => attachProgressMetrics(userId, b))
  );

  // Sync alerts for active budgets
  await Promise.all(
    enrichedBudgets
      .filter((b) => b.status === BUDGET_STATUSES.ACTIVE)
      .map((b) => syncBudgetAlerts(userId, b))
  );

  const enrichedActive = await Promise.all(
    allActiveDocs.map((b) => attachProgressMetrics(userId, b))
  );

  // Compute summary without double-counting overall + category budgets:
  // If overall active budgets exist, totalBudget uses overall; otherwise sums category budgets.
  const overallActive = enrichedActive.filter(
    (b) => b.type === BUDGET_TYPES.OVERALL
  );
  const categoryActive = enrichedActive.filter(
    (b) => b.type === BUDGET_TYPES.CATEGORY
  );

  const summarySource =
    overallActive.length > 0 ? overallActive : categoryActive;

  const totalBudgetAmount = roundMoney(
    summarySource.reduce((sum, b) => sum + b.amount, 0)
  );
  const totalSpentAmount = roundMoney(
    summarySource.reduce((sum, b) => sum + b.spentAmount, 0)
  );
  const remainingBudget = Math.max(
    0,
    roundMoney(totalBudgetAmount - totalSpentAmount)
  );
  const utilizationPercentage =
    totalBudgetAmount > 0
      ? roundMoney((totalSpentAmount / totalBudgetAmount) * 100)
      : 0;

  return {
    budgets: enrichedBudgets,
    summary: {
      totalBudgetsCount: enrichedActive.length,
      overallCount: overallActive.length,
      categoryCount: categoryActive.length,
      exceededCount: enrichedActive.filter((b) => b.isExceeded).length,
      totalBudgetAmount,
      totalSpentAmount,
      remainingBudget,
      utilizationPercentage,
    },
    alerts: unreadAlerts.map((a) => a.toJSON()),
  };
}

/**
 * Retrieves a single budget by ID with live progress and alerts.
 */
async function getBudgetById(userId, budgetId) {
  const budget = await Budget.findOne({ _id: budgetId, userId });
  if (!budget) {
    throw new ApiError(404, 'Budget not found.');
  }

  const enriched = await attachProgressMetrics(userId, budget);
  await syncBudgetAlerts(userId, enriched);

  const alerts = await BudgetAlert.find({ userId, budgetId: budget._id }).sort({
    threshold: 1,
  });

  return {
    budget: enriched,
    alerts: alerts.map((a) => a.toJSON()),
  };
}

/**
 * Updates a budget while re-checking dates and overlap policy.
 */
async function updateBudget(userId, budgetId, updates) {
  const budget = await Budget.findOne({ _id: budgetId, userId });
  if (!budget) {
    throw new ApiError(404, 'Budget not found.');
  }

  const nextType = updates.type ? updates.type.toLowerCase() : budget.type;
  const nextCategoryId =
    nextType === BUDGET_TYPES.OVERALL
      ? null
      : updates.categoryId !== undefined
      ? updates.categoryId
      : budget.categoryId;
  const nextCategoryName =
    nextType === BUDGET_TYPES.OVERALL
      ? ''
      : updates.categoryName !== undefined
      ? updates.categoryName.trim()
      : budget.categoryName;

  if (nextType === BUDGET_TYPES.CATEGORY && !nextCategoryId && !nextCategoryName) {
    throw new ApiError(
      400,
      'Category name or category ID is required for a category budget.'
    );
  }

  const nextStart = updates.startDate
    ? toUtcStartOfDay(updates.startDate)
    : budget.startDate;
  const nextEnd = updates.endDate
    ? toUtcEndOfDay(updates.endDate)
    : budget.endDate;

  if (nextEnd <= nextStart) {
    throw new ApiError(400, 'End date must be on or after start date.');
  }

  const nextStatus = updates.status || budget.status;
  if (nextStatus === BUDGET_STATUSES.ACTIVE) {
    await ensureNoOverlappingBudget({
      userId,
      type: nextType,
      categoryId: nextCategoryId,
      categoryName: nextCategoryName,
      startDate: nextStart,
      endDate: nextEnd,
      excludeBudgetId: budget._id,
    });
  }

  if (updates.name !== undefined) budget.name = updates.name.trim();
  budget.type = nextType;
  budget.categoryId = nextCategoryId;
  budget.categoryName = nextCategoryName;
  if (updates.amount !== undefined) budget.amount = roundMoney(updates.amount);
  if (updates.period !== undefined) budget.period = updates.period.toLowerCase();
  budget.startDate = nextStart;
  budget.endDate = nextEnd;
  if (updates.alertThreshold !== undefined) {
    budget.alertThreshold = updates.alertThreshold;
  }
  if (updates.description !== undefined) {
    budget.description = updates.description.trim();
  }
  budget.status = nextStatus;

  await budget.save();

  const enriched = await attachProgressMetrics(userId, budget);
  await syncBudgetAlerts(userId, enriched);
  return enriched;
}

/**
 * Activates, deactivates, or archives a budget.
 */
async function updateBudgetStatus(userId, budgetId, status) {
  const budget = await Budget.findOne({ _id: budgetId, userId });
  if (!budget) {
    throw new ApiError(404, 'Budget not found.');
  }

  if (status === BUDGET_STATUSES.ACTIVE) {
    await ensureNoOverlappingBudget({
      userId,
      type: budget.type,
      categoryId: budget.categoryId,
      categoryName: budget.categoryName,
      startDate: budget.startDate,
      endDate: budget.endDate,
      excludeBudgetId: budget._id,
    });
  }

  budget.status = status;
  await budget.save();

  return attachProgressMetrics(userId, budget);
}

/**
 * Deletes a budget or archives it if alerts exist (or ?archive=true) to preserve history.
 */
async function deleteOrArchiveBudget(userId, budgetId, forceArchive = false) {
  const budget = await Budget.findOne({ _id: budgetId, userId });
  if (!budget) {
    throw new ApiError(404, 'Budget not found.');
  }

  const alertCount = await BudgetAlert.countDocuments({
    userId,
    budgetId: budget._id,
  });

  if (forceArchive || alertCount > 0) {
    budget.status = BUDGET_STATUSES.ARCHIVED;
    await budget.save();
    return {
      action: 'archived',
      budget: budget.toJSON(),
    };
  }

  await Budget.deleteOne({ _id: budget._id, userId });
  return {
    action: 'deleted',
    deletedId: budget._id.toString(),
  };
}

/**
 * Returns overall & per-budget progress for active budgets.
 */
async function getBudgetProgress(userId) {
  const activeBudgets = await Budget.find({
    userId,
    status: BUDGET_STATUSES.ACTIVE,
  }).sort({ type: -1, startDate: -1 });

  const enriched = await Promise.all(
    activeBudgets.map((b) => attachProgressMetrics(userId, b))
  );

  await Promise.all(enriched.map((b) => syncBudgetAlerts(userId, b)));

  const overall = enriched.filter((b) => b.type === BUDGET_TYPES.OVERALL);
  const categories = enriched.filter((b) => b.type === BUDGET_TYPES.CATEGORY);
  const source = overall.length > 0 ? overall : categories;

  const totalBudget = roundMoney(source.reduce((s, b) => s + b.amount, 0));
  const totalSpent = roundMoney(source.reduce((s, b) => s + b.spentAmount, 0));
  const remainingBudget = Math.max(0, roundMoney(totalBudget - totalSpent));
  const utilizationPercentage =
    totalBudget > 0 ? roundMoney((totalSpent / totalBudget) * 100) : 0;

  return {
    totalBudget,
    totalSpent,
    remainingBudget,
    utilizationPercentage,
    isExceeded: totalSpent > totalBudget,
    budgets: enriched,
  };
}

/**
 * Returns aggregated budget counts, utilization overview, and active alerts.
 */
async function getBudgetStatistics(userId) {
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const [statusAgg, progress, alerts] = await Promise.all([
    Budget.aggregate([
      { $match: { userId: userObjectId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
    ]),
    getBudgetProgress(userId),
    BudgetAlert.find({ userId })
      .sort({ triggeredAt: -1 })
      .limit(25)
      .populate('budgetId', 'name type period'),
  ]);

  const counts = {
    total: 0,
    active: 0,
    inactive: 0,
    archived: 0,
  };

  for (const row of statusAgg) {
    counts.total += row.count;
    if (row._id === BUDGET_STATUSES.ACTIVE) counts.active = row.count;
    if (row._id === BUDGET_STATUSES.INACTIVE) counts.inactive = row.count;
    if (row._id === BUDGET_STATUSES.ARCHIVED) counts.archived = row.count;
  }

  return {
    counts,
    progress: {
      totalBudget: progress.totalBudget,
      totalSpent: progress.totalSpent,
      remainingBudget: progress.remainingBudget,
      utilizationPercentage: progress.utilizationPercentage,
      exceededBudgetsCount: progress.budgets.filter((b) => b.isExceeded).length,
    },
    alerts: alerts.map((a) => a.toJSON()),
  };
}

/**
 * Returns category-wise budgeted vs actual spending breakdown.
 */
async function getCategoryBreakdown(userId) {
  const categoryBudgets = await Budget.find({
    userId,
    type: BUDGET_TYPES.CATEGORY,
    status: { $ne: BUDGET_STATUSES.ARCHIVED },
  }).sort({ startDate: -1 });

  const enriched = await Promise.all(
    categoryBudgets.map((b) => attachProgressMetrics(userId, b))
  );

  const breakdown = enriched.map((b) => ({
    budgetId: b._id,
    name: b.name,
    categoryName: b.categoryName || b.name,
    budgetedAmount: b.amount,
    spentAmount: b.spentAmount,
    remainingAmount: b.remainingAmount,
    utilizationPercentage: b.utilizationPercentage,
    isExceeded: b.isExceeded,
    status: b.status,
  }));

  return { breakdown };
}

/**
 * Returns month-by-month budgeted vs actual spending comparison across budgets.
 */
async function getMonthlyComparison(userId) {
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const budgets = await Budget.find({
    userId: userObjectId,
    status: { $ne: BUDGET_STATUSES.ARCHIVED },
  }).sort({ startDate: 1 });

  const monthlyMap = new Map();

  for (const budget of budgets) {
    const d = new Date(budget.startDate);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(
      2,
      '0'
    )}`;

    const spent = await computeSpentForBudget(userId, budget);

    if (!monthlyMap.has(key)) {
      monthlyMap.set(key, {
        month: key,
        overallBudgeted: 0,
        categoryBudgeted: 0,
        spent: 0,
      });
    }

    const entry = monthlyMap.get(key);
    if (budget.type === BUDGET_TYPES.OVERALL) {
      entry.overallBudgeted = roundMoney(entry.overallBudgeted + budget.amount);
      entry.spent = roundMoney(Math.max(entry.spent, spent));
    } else {
      entry.categoryBudgeted = roundMoney(
        entry.categoryBudgeted + budget.amount
      );
      if (entry.overallBudgeted === 0) {
        entry.spent = roundMoney(entry.spent + spent);
      }
    }
  }

  const comparison = Array.from(monthlyMap.values()).map((row) => ({
    month: row.month,
    budgeted:
      row.overallBudgeted > 0 ? row.overallBudgeted : row.categoryBudgeted,
    spent: row.spent,
  }));

  return { comparison };
}

/**
 * Marks a budget alert as read for the authenticated user.
 */
async function markAlertRead(userId, alertId) {
  const alert = await BudgetAlert.findOneAndUpdate(
    { _id: alertId, userId },
    { $set: { isRead: true } },
    { new: true }
  );

  if (!alert) {
    throw new ApiError(404, 'Budget alert not found.');
  }

  return alert.toJSON();
}

module.exports = {
  getBudgetCategories,
  createBudgetCategory,
  updateBudgetCategory,
  deleteBudgetCategory,
  createBudget,
  getBudgets,
  getBudgetById,
  updateBudget,
  updateBudgetStatus,
  deleteOrArchiveBudget,
  getBudgetProgress,
  getBudgetStatistics,
  getCategoryBreakdown,
  getMonthlyComparison,
  markAlertRead,
};
