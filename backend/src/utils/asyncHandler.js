/**
 * Wraps an async Express route/controller handler so rejected promises
 * are automatically forwarded to the global error middleware.
 *
 * @param {Function} fn - Async Express handler (req, res, next)
 * @returns {Function} Wrapped Express middleware
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
