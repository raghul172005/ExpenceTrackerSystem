const express = require('express');
const { protect } = require('../../middlewares/auth.middleware');
const validateRequest = require('../../middlewares/validate.middleware');
const goalController = require('./goal.controller');
const {
  goalIdValidator,
  goalTypeIdValidator,
  createGoalTypeValidator,
  updateGoalTypeValidator,
  createGoalValidator,
  getGoalsValidator,
  updateGoalValidator,
  updateGoalStatusValidator,
  goalTransactionValidator,
  goalHistoryValidator,
} = require('./goal.validator');

const router = express.Router();

// All Financial Goals endpoints require verified JWT authentication
router.use(protect);

// Specific paths must come before /:id
router.get('/statistics', goalController.getGoalStatistics);

router.get('/types', goalController.getGoalTypes);
router.post(
  '/types',
  createGoalTypeValidator,
  validateRequest,
  goalController.createGoalType
);
router.put(
  '/types/:typeId',
  updateGoalTypeValidator,
  validateRequest,
  goalController.updateGoalType
);
router.delete(
  '/types/:typeId',
  goalTypeIdValidator,
  validateRequest,
  goalController.deleteGoalType
);

router.post('/', createGoalValidator, validateRequest, goalController.createGoal);

router.get('/', getGoalsValidator, validateRequest, goalController.getGoals);

router.get(
  '/:id',
  goalIdValidator,
  validateRequest,
  goalController.getGoalById
);

router.put(
  '/:id',
  updateGoalValidator,
  validateRequest,
  goalController.updateGoal
);

router.patch(
  '/:id/status',
  updateGoalStatusValidator,
  validateRequest,
  goalController.updateGoalStatus
);

router.delete(
  '/:id',
  goalIdValidator,
  validateRequest,
  goalController.deleteGoal
);

router.post(
  '/:id/contributions',
  goalTransactionValidator,
  validateRequest,
  goalController.addContribution
);

router.post(
  '/:id/withdrawals',
  goalTransactionValidator,
  validateRequest,
  goalController.withdrawSavings
);

router.get(
  '/:id/history',
  goalHistoryValidator,
  validateRequest,
  goalController.getGoalHistory
);

module.exports = router;
