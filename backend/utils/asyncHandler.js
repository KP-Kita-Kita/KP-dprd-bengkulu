/**
 * Wraps an async route handler to catch errors and send a consistent 500 response.
 * Eliminates repetitive try/catch blocks in every controller method.
 *
 * @param {Function} fn - Async (req, res, next) handler
 * @returns {Function} Express middleware
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch((error) => {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan server.' });
  });
};

module.exports = asyncHandler;
