const mongoose = require('mongoose');
const Goal = require('./goal.model');
const GoalType = require('./goalType.model');
const GoalContribution = require('./goalContribution.model');
const ApiError = require('../../utils/ApiError');
const {
  DEFAULT_GOAL_TYPES,
  GOAL_STATUSES,
  CONTRIBUTION_TYPES,
} = require('./goal.constants');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

/**
 * Executes a callback inside a MongoDB ACID transaction when supported
 * (Atlas / Replica Set). Falls back cleanly to atomic single-document operations
 * if running against a standalone local MongoDB instance.
 *
 * @param {Function} transactionalFn - Receives (session | null)
 * @param {Function} standaloneFallbackFn - Fallback when replica set transactions are unsupported
 */
async function executeAtomically(transactionalFn, standaloneFallbackFn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await transactionalFn(session);
    });
    return result;
  } catch (error) {
    const msg = String(error?.message || '').toLowerCase();
    const isStandaloneUnsupported =
      error?.code === 20 ||
      error?.codeName === 'IllegalOperation' ||
      msg.includes('replica set') ||
      msg.includes('retryable writes') ||
      msg.includes('transactions are only allowed');

    if (isStandaloneUnsupported) {
      return standaloneFallbackFn();
    }

    throw error;
  } finally {
    await session.endSession();
  }
}

/**
 * Ensures a user has the starter goal types initialized if they have none yet.
 */
async function ensureUserHasGoalTypes(userId) {
  const existingCount = await GoalType.countDocuments({ userId });
  if (existingCount > 0) return;

  const operations = DEFAULT_GOAL_TYPES.map((name) => {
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

  await GoalType.bulkWrite(operations, { ordered: false });
}

/**
 * Lists all goal types owned by the authenticated user.
 */
async function getGoalTypes(userId) {
  await ensureUserHasGoalTypes(userId);
  const types = await GoalType.find({ userId }).sort({ isDefault: -1, name: 1 });
  return types.map((t) => t.toJSON());
}

/**
 * Creates a custom goal type for the authenticated user.
 */
async function createGoalType(userId, name) {
  await ensureUserHasGoalTypes(userId);
  const trimmedName = name.trim();
  const normalizedName = trimmedName.toLowerCase();

  const duplicate = await GoalType.findOne({ userId, normalizedName });
  if (duplicate) {
    throw new ApiError(409, `Goal type "${trimmedName}" already exists.`);
  }

  const created = await GoalType.create({
    userId,
    name: trimmedName,
    normalizedName,
    isDefault: false,
  });

  return created.toJSON();
}

/**
 * Updates/renames a goal type and updates existing goals using the old name.
 */
async function updateGoalType(userId, typeId, name) {
  const goalTypeDoc = await GoalType.findOne({ _id: typeId, userId });
  if (!goalTypeDoc) {
    throw new ApiError(404, 'Goal type not found.');
  }

  const trimmedName = name.trim();
  const normalizedName = trimmedName.toLowerCase();

  const duplicate = await GoalType.findOne({
    userId,
    normalizedName,
    _id: { $ne: goalTypeDoc._id },
  });
  if (duplicate) {
    throw new ApiError(409, `Goal type "${trimmedName}" already exists.`);
  }

  const previousName = goalTypeDoc.name;
  goalTypeDoc.name = trimmedName;
  goalTypeDoc.normalizedName = normalizedName;
  await goalTypeDoc.save();

  if (previousName !== trimmedName) {
    await Goal.updateMany(
      { userId, goalType: previousName },
      { $set: { goalType: trimmedName } }
    );
  }

  return goalTypeDoc.toJSON();
}

/**
 * Deletes a goal type if no goals are currently assigned to it.
 */
async function deleteGoalType(userId, typeId) {
  const goalTypeDoc = await GoalType.findOne({ _id: typeId, userId });
  if (!goalTypeDoc) {
    throw new ApiError(404, 'Goal type not found.');
  }

  const inUseCount = await Goal.countDocuments({
    userId,
    goalType: goalTypeDoc.name,
  });

  if (inUseCount > 0) {
    throw new ApiError(
      400,
      `Cannot delete "${goalTypeDoc.name}" because ${inUseCount} goal(s) currently use it.`
    );
  }

  await GoalType.deleteOne({ _id: goalTypeDoc._id, userId });
  return { deletedId: goalTypeDoc._id.toString() };
}

/**
 * Creates a new financial goal for the authenticated user.
 * Records an initial contribution log if currentSavings > 0.
 */
async function createGoal(userId, data) {
  const targetAmount = roundMoney(data.targetAmount);
  const initialSavings = roundMoney(data.currentSavings || 0);
  const startDate = data.startDate ? new Date(data.startDate) : new Date();
  const targetDate = new Date(data.targetDate);

  if (targetDate <= startDate) {
    throw new ApiError(400, 'Target date must be after the start date.');
  }

  const isAlreadyCompleted = initialSavings >= targetAmount;
  const resolvedStatus = isAlreadyCompleted
    ? GOAL_STATUSES.COMPLETED
    : data.status || GOAL_STATUSES.ACTIVE;

  const goalPayload = {
    userId,
    name: data.name.trim(),
    goalType: data.goalType.trim(),
    targetAmount,
    currentSavings: initialSavings,
    startDate,
    targetDate,
    description: data.description ? data.description.trim() : '',
    color: data.color || '#10B981',
    status: resolvedStatus,
    completedAt:
      resolvedStatus === GOAL_STATUSES.COMPLETED ? new Date() : null,
  };

  return executeAtomically(
    async (session) => {
      const [created] = await Goal.create([goalPayload], { session });

      if (initialSavings > 0) {
        await GoalContribution.create(
          [
            {
              userId,
              goalId: created._id,
              type: CONTRIBUTION_TYPES.CONTRIBUTION,
              amount: initialSavings,
              balanceBefore: 0,
              balanceAfter: initialSavings,
              note: 'Initial goal savings',
              transactionDate: startDate,
            },
          ],
          { session }
        );
      }

      return created.toJSON();
    },
    async () => {
      const created = await Goal.create(goalPayload);

      if (initialSavings > 0) {
        try {
          await GoalContribution.create({
            userId,
            goalId: created._id,
            type: CONTRIBUTION_TYPES.CONTRIBUTION,
            amount: initialSavings,
            balanceBefore: 0,
            balanceAfter: initialSavings,
            note: 'Initial goal savings',
            transactionDate: startDate,
          });
        } catch (err) {
          await Goal.findByIdAndDelete(created._id);
          throw err;
        }
      }

      return created.toJSON();
    }
  );
}

/**
 * Retrieves all goals belonging to the authenticated user with filters and KPI summary.
 */
async function getGoals(userId, query = {}) {
  const filter = { userId };

  if (query.status) {
    filter.status = query.status;
  }

  if (query.goalType) {
    filter.goalType = query.goalType;
  }

  if (query.search) {
    filter.name = { $regex: escapeRegex(query.search.trim()), $options: 'i' };
  }

  const sortField = query.sortBy || 'targetDate';
  const sortOrder = sortField === 'createdAt' ? -1 : 1;

  const [goals, allUserGoals] = await Promise.all([
    Goal.find(filter).sort({ [sortField]: sortOrder, createdAt: -1 }),
    Goal.find({ userId }).select('targetAmount currentSavings status').lean(),
  ]);

  const summary = allUserGoals.reduce(
    (acc, item) => {
      if (item.status !== GOAL_STATUSES.ARCHIVED) {
        acc.totalGoals += 1;
        acc.totalTargetAmount = roundMoney(
          acc.totalTargetAmount + (item.targetAmount || 0)
        );
        acc.totalSavedAmount = roundMoney(
          acc.totalSavedAmount + (item.currentSavings || 0)
        );
        const rem = Math.max(
          0,
          (item.targetAmount || 0) - (item.currentSavings || 0)
        );
        acc.remainingAmount = roundMoney(acc.remainingAmount + rem);
      }
      if (item.status === GOAL_STATUSES.ACTIVE) acc.activeGoals += 1;
      if (item.status === GOAL_STATUSES.COMPLETED) acc.completedGoals += 1;
      if (item.status === GOAL_STATUSES.PAUSED) acc.pausedGoals += 1;
      if (item.status === GOAL_STATUSES.ARCHIVED) acc.archivedGoals += 1;
      return acc;
    },
    {
      totalGoals: 0,
      activeGoals: 0,
      completedGoals: 0,
      pausedGoals: 0,
      archivedGoals: 0,
      totalTargetAmount: 0,
      totalSavedAmount: 0,
      remainingAmount: 0,
    }
  );

  return {
    goals: goals.map((g) => g.toJSON()),
    summary,
  };
}

/**
 * Retrieves a single goal by ID after verifying ownership.
 */
async function getGoalById(userId, goalId) {
  const goal = await Goal.findOne({ _id: goalId, userId });

  if (!goal) {
    throw new ApiError(404, 'Financial goal not found.');
  }

  return goal.toJSON();
}

/**
 * Updates goal metadata and recalculates completion status if targetAmount changes.
 */
async function updateGoal(userId, goalId, updates) {
  const goal = await Goal.findOne({ _id: goalId, userId });

  if (!goal) {
    throw new ApiError(404, 'Financial goal not found.');
  }

  const nextStart = updates.startDate
    ? new Date(updates.startDate)
    : new Date(goal.startDate);
  const nextTarget = updates.targetDate
    ? new Date(updates.targetDate)
    : new Date(goal.targetDate);

  if (nextTarget <= nextStart) {
    throw new ApiError(400, 'Target date must be after the start date.');
  }

  if (updates.name !== undefined) goal.name = updates.name.trim();
  if (updates.goalType !== undefined) goal.goalType = updates.goalType.trim();
  if (updates.targetAmount !== undefined) {
    goal.targetAmount = roundMoney(updates.targetAmount);
  }
  if (updates.startDate !== undefined) goal.startDate = nextStart;
  if (updates.targetDate !== undefined) goal.targetDate = nextTarget;
  if (updates.description !== undefined) {
    goal.description = updates.description.trim();
  }
  if (updates.color !== undefined) goal.color = updates.color.trim();

  if (updates.status !== undefined) {
    goal.status = updates.status;
    goal.completedAt =
      updates.status === GOAL_STATUSES.COMPLETED
        ? goal.completedAt || new Date()
        : null;
  } else if (goal.status !== GOAL_STATUSES.ARCHIVED) {
    if (goal.currentSavings >= goal.targetAmount) {
      goal.status = GOAL_STATUSES.COMPLETED;
      goal.completedAt = goal.completedAt || new Date();
    } else if (goal.status === GOAL_STATUSES.COMPLETED) {
      goal.status = GOAL_STATUSES.ACTIVE;
      goal.completedAt = null;
    }
  }

  await goal.save();
  return goal.toJSON();
}

/**
 * Updates only the status of a goal.
 */
async function updateGoalStatus(userId, goalId, status) {
  const goal = await Goal.findOne({ _id: goalId, userId });

  if (!goal) {
    throw new ApiError(404, 'Financial goal not found.');
  }

  goal.status = status;
  goal.completedAt =
    status === GOAL_STATUSES.COMPLETED ? goal.completedAt || new Date() : null;

  await goal.save();
  return goal.toJSON();
}

/**
 * Deletes an unused goal or archives it when history exists (or ?archive=true)
 * so financial history is preserved.
 */
async function deleteOrArchiveGoal(userId, goalId, forceArchive = false) {
  const goal = await Goal.findOne({ _id: goalId, userId });

  if (!goal) {
    throw new ApiError(404, 'Financial goal not found.');
  }

  const historyCount = await GoalContribution.countDocuments({
    userId,
    goalId: goal._id,
  });

  if (forceArchive || historyCount > 0) {
    goal.status = GOAL_STATUSES.ARCHIVED;
    await goal.save();
    return {
      action: 'archived',
      goal: goal.toJSON(),
    };
  }

  await Goal.deleteOne({ _id: goal._id, userId });
  return {
    action: 'deleted',
    deletedId: goal._id.toString(),
  };
}

/**
 * Atomically adds a savings contribution to a goal and logs history.
 */
async function addContribution(userId, goalId, { amount, note, transactionDate }) {
  const cleanAmount = roundMoney(amount);
  const txDate = transactionDate ? new Date(transactionDate) : new Date();

  if (cleanAmount <= 0) {
    throw new ApiError(400, 'Contribution amount must be greater than 0.');
  }

  return executeAtomically(
    async (session) => {
      const goal = await Goal.findOne({ _id: goalId, userId }).session(session);
      if (!goal) {
        throw new ApiError(404, 'Financial goal not found.');
      }

      if (goal.status === GOAL_STATUSES.ARCHIVED) {
        throw new ApiError(
          400,
          'Cannot add contributions to an archived goal. Reactivate it first.'
        );
      }

      const balanceBefore = roundMoney(goal.currentSavings);
      const balanceAfter = roundMoney(balanceBefore + cleanAmount);

      goal.currentSavings = balanceAfter;
      if (balanceAfter >= goal.targetAmount) {
        goal.status = GOAL_STATUSES.COMPLETED;
        goal.completedAt = goal.completedAt || new Date();
      }

      await goal.save({ session });

      const [contribution] = await GoalContribution.create(
        [
          {
            userId,
            goalId: goal._id,
            type: CONTRIBUTION_TYPES.CONTRIBUTION,
            amount: cleanAmount,
            balanceBefore,
            balanceAfter,
            note: note ? note.trim() : '',
            transactionDate: txDate,
          },
        ],
        { session }
      );

      return {
        goal: goal.toJSON(),
        transaction: contribution.toJSON(),
      };
    },
    async () => {
      const updatedGoal = await Goal.findOneAndUpdate(
        {
          _id: goalId,
          userId,
          status: { $ne: GOAL_STATUSES.ARCHIVED },
        },
        { $inc: { currentSavings: cleanAmount } },
        { new: true }
      );

      if (!updatedGoal) {
        const existing = await Goal.findOne({ _id: goalId, userId });
        if (!existing) throw new ApiError(404, 'Financial goal not found.');
        throw new ApiError(
          400,
          'Cannot add contributions to an archived goal. Reactivate it first.'
        );
      }

      const balanceAfter = roundMoney(updatedGoal.currentSavings);
      const balanceBefore = roundMoney(balanceAfter - cleanAmount);

      if (
        balanceAfter >= updatedGoal.targetAmount &&
        updatedGoal.status !== GOAL_STATUSES.COMPLETED
      ) {
        updatedGoal.status = GOAL_STATUSES.COMPLETED;
        updatedGoal.completedAt = updatedGoal.completedAt || new Date();
        await updatedGoal.save();
      }

      try {
        const contribution = await GoalContribution.create({
          userId,
          goalId: updatedGoal._id,
          type: CONTRIBUTION_TYPES.CONTRIBUTION,
          amount: cleanAmount,
          balanceBefore,
          balanceAfter,
          note: note ? note.trim() : '',
          transactionDate: txDate,
        });

        return {
          goal: updatedGoal.toJSON(),
          transaction: contribution.toJSON(),
        };
      } catch (err) {
        await Goal.updateOne(
          { _id: updatedGoal._id, userId },
          { $inc: { currentSavings: -cleanAmount } }
        );
        throw err;
      }
    }
  );
}

/**
 * Atomically withdraws savings from a goal after verifying sufficient balance.
 */
async function withdrawSavings(userId, goalId, { amount, note, transactionDate }) {
  const cleanAmount = roundMoney(amount);
  const txDate = transactionDate ? new Date(transactionDate) : new Date();

  if (cleanAmount <= 0) {
    throw new ApiError(400, 'Withdrawal amount must be greater than 0.');
  }

  return executeAtomically(
    async (session) => {
      const goal = await Goal.findOne({ _id: goalId, userId }).session(session);
      if (!goal) {
        throw new ApiError(404, 'Financial goal not found.');
      }

      if (goal.status === GOAL_STATUSES.ARCHIVED) {
        throw new ApiError(
          400,
          'Cannot withdraw from an archived goal. Reactivate it first.'
        );
      }

      if (cleanAmount > goal.currentSavings) {
        throw new ApiError(
          400,
          `Withdrawal exceeds available goal savings (₹${roundMoney(
            goal.currentSavings
          )}).`
        );
      }

      const balanceBefore = roundMoney(goal.currentSavings);
      const balanceAfter = roundMoney(balanceBefore - cleanAmount);

      goal.currentSavings = balanceAfter;
      if (
        balanceAfter < goal.targetAmount &&
        goal.status === GOAL_STATUSES.COMPLETED
      ) {
        goal.status = GOAL_STATUSES.ACTIVE;
        goal.completedAt = null;
      }

      await goal.save({ session });

      const [withdrawal] = await GoalContribution.create(
        [
          {
            userId,
            goalId: goal._id,
            type: CONTRIBUTION_TYPES.WITHDRAWAL,
            amount: cleanAmount,
            balanceBefore,
            balanceAfter,
            note: note ? note.trim() : '',
            transactionDate: txDate,
          },
        ],
        { session }
      );

      return {
        goal: goal.toJSON(),
        transaction: withdrawal.toJSON(),
      };
    },
    async () => {
      const updatedGoal = await Goal.findOneAndUpdate(
        {
          _id: goalId,
          userId,
          status: { $ne: GOAL_STATUSES.ARCHIVED },
          currentSavings: { $gte: cleanAmount },
        },
        { $inc: { currentSavings: -cleanAmount } },
        { new: true }
      );

      if (!updatedGoal) {
        const existing = await Goal.findOne({ _id: goalId, userId });
        if (!existing) throw new ApiError(404, 'Financial goal not found.');
        if (existing.status === GOAL_STATUSES.ARCHIVED) {
          throw new ApiError(
            400,
            'Cannot withdraw from an archived goal. Reactivate it first.'
          );
        }
        throw new ApiError(
          400,
          `Withdrawal exceeds available goal savings (₹${roundMoney(
            existing.currentSavings
          )}).`
        );
      }

      const balanceAfter = roundMoney(updatedGoal.currentSavings);
      const balanceBefore = roundMoney(balanceAfter + cleanAmount);

      if (
        balanceAfter < updatedGoal.targetAmount &&
        updatedGoal.status === GOAL_STATUSES.COMPLETED
      ) {
        updatedGoal.status = GOAL_STATUSES.ACTIVE;
        updatedGoal.completedAt = null;
        await updatedGoal.save();
      }

      try {
        const withdrawal = await GoalContribution.create({
          userId,
          goalId: updatedGoal._id,
          type: CONTRIBUTION_TYPES.WITHDRAWAL,
          amount: cleanAmount,
          balanceBefore,
          balanceAfter,
          note: note ? note.trim() : '',
          transactionDate: txDate,
        });

        return {
          goal: updatedGoal.toJSON(),
          transaction: withdrawal.toJSON(),
        };
      } catch (err) {
        await Goal.updateOne(
          { _id: updatedGoal._id, userId },
          { $inc: { currentSavings: cleanAmount } }
        );
        throw err;
      }
    }
  );
}

/**
 * Retrieves contribution and withdrawal history for a specific goal.
 */
async function getGoalHistory(userId, goalId, query = {}) {
  const goal = await Goal.findOne({ _id: goalId, userId });

  if (!goal) {
    throw new ApiError(404, 'Financial goal not found.');
  }

  const filter = { userId, goalId: goal._id };
  if (query.type) {
    filter.type = query.type;
  }

  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 50;

  const [transactions, totalItems, totalsAgg] = await Promise.all([
    GoalContribution.find(filter)
      .sort({ transactionDate: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    GoalContribution.countDocuments(filter),
    GoalContribution.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          goalId: goal._id,
        },
      },
      {
        $group: {
          _id: '$type',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  let totalContributed = 0;
  let totalWithdrawn = 0;
  let transactionCount = 0;

  for (const row of totalsAgg) {
    transactionCount += row.count;
    if (row._id === CONTRIBUTION_TYPES.CONTRIBUTION) {
      totalContributed = roundMoney(row.totalAmount);
    }
    if (row._id === CONTRIBUTION_TYPES.WITHDRAWAL) {
      totalWithdrawn = roundMoney(row.totalAmount);
    }
  }

  return {
    goal: goal.toJSON(),
    history: transactions.map((t) => t.toJSON()),
    summary: {
      totalContributed,
      totalWithdrawn,
      transactionCount,
    },
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit) || 1,
    },
  };
}

/**
 * Generates MongoDB aggregation statistics across all goals and monthly savings flow.
 */
async function getGoalStatistics(userId) {
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const [statusAgg, typeAgg, monthlyFlowAgg, goals] = await Promise.all([
    Goal.aggregate([
      { $match: { userId: userObjectId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          targetSum: { $sum: '$targetAmount' },
          savedSum: { $sum: '$currentSavings' },
        },
      },
    ]),
    Goal.aggregate([
      {
        $match: {
          userId: userObjectId,
          status: { $ne: GOAL_STATUSES.ARCHIVED },
        },
      },
      {
        $group: {
          _id: '$goalType',
          count: { $sum: 1 },
          targetAmount: { $sum: '$targetAmount' },
          savedAmount: { $sum: '$currentSavings' },
        },
      },
      { $sort: { savedAmount: -1 } },
    ]),
    GoalContribution.aggregate([
      { $match: { userId: userObjectId } },
      {
        $group: {
          _id: {
            year: { $year: '$transactionDate' },
            month: { $month: '$transactionDate' },
          },
          contributions: {
            $sum: {
              $cond: [
                { $eq: ['$type', CONTRIBUTION_TYPES.CONTRIBUTION] },
                '$amount',
                0,
              ],
            },
          },
          withdrawals: {
            $sum: {
              $cond: [
                { $eq: ['$type', CONTRIBUTION_TYPES.WITHDRAWAL] },
                '$amount',
                0,
              ],
            },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    Goal.find({
      userId: userObjectId,
      status: { $ne: GOAL_STATUSES.ARCHIVED },
    })
      .sort({ targetDate: 1 })
      .limit(8),
  ]);

  const overview = {
    totalGoals: 0,
    activeGoals: 0,
    completedGoals: 0,
    pausedGoals: 0,
    archivedGoals: 0,
    totalTargetAmount: 0,
    totalSavedAmount: 0,
    remainingAmount: 0,
    overallProgressPercentage: 0,
  };

  for (const row of statusAgg) {
    if (row._id === GOAL_STATUSES.ARCHIVED) {
      overview.archivedGoals = row.count;
      continue;
    }

    overview.totalGoals += row.count;
    overview.totalTargetAmount = roundMoney(
      overview.totalTargetAmount + row.targetSum
    );
    overview.totalSavedAmount = roundMoney(
      overview.totalSavedAmount + row.savedSum
    );

    if (row._id === GOAL_STATUSES.ACTIVE) overview.activeGoals = row.count;
    if (row._id === GOAL_STATUSES.COMPLETED) overview.completedGoals = row.count;
    if (row._id === GOAL_STATUSES.PAUSED) overview.pausedGoals = row.count;
  }

  overview.remainingAmount = Math.max(
    0,
    roundMoney(overview.totalTargetAmount - overview.totalSavedAmount)
  );
  overview.overallProgressPercentage =
    overview.totalTargetAmount > 0
      ? Math.min(
          100,
          roundMoney(
            (overview.totalSavedAmount / overview.totalTargetAmount) * 100
          )
        )
      : 0;

  const monthlyFlow = monthlyFlowAgg.map((row) => ({
    label: `${row._id.year}-${String(row._id.month).padStart(2, '0')}`,
    contributions: roundMoney(row.contributions),
    withdrawals: roundMoney(row.withdrawals),
  }));

  const goalProgressList = goals.map((g) => {
    const json = g.toJSON();
    return {
      _id: json._id,
      name: json.name,
      goalType: json.goalType,
      targetAmount: json.targetAmount,
      currentSavings: json.currentSavings,
      remainingAmount: json.remainingAmount,
      progressPercentage: json.progressPercentage,
      color: json.color,
    };
  });

  return {
    overview,
    typeBreakdown: typeAgg.map((row) => ({
      goalType: row._id,
      count: row.count,
      targetAmount: roundMoney(row.targetAmount),
      savedAmount: roundMoney(row.savedAmount),
    })),
    monthlyFlow,
    goalProgressList,
  };
}

module.exports = {
  getGoalTypes,
  createGoalType,
  updateGoalType,
  deleteGoalType,
  createGoal,
  getGoals,
  getGoalById,
  updateGoal,
  updateGoalStatus,
  deleteOrArchiveGoal,
  addContribution,
  withdrawSavings,
  getGoalHistory,
  getGoalStatistics,
};
