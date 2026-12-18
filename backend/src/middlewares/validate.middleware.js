const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Checks express-validator results and throws a 400 ApiError with field-level
 * error details if any validation rules failed.
 */
function validateRequest(req, res, next) {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  const formattedErrors = result.array().map((err) => ({
    field: err.path,
    message: err.msg,
  }));

  return next(new ApiError(400, 'Validation failed', formattedErrors));
}

module.exports = validateRequest;
