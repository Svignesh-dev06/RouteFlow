// ============================================================
// Backend/middleware/errorHandler.js
//
// Purpose: Centralized Express error-handling middleware.
//
// How Express recognizes it as an error handler:
//   It must accept FOUR arguments: (err, req, res, next).
//   Express skips it for normal requests and only calls it
//   when next(error) is called somewhere in a route/controller.
//
// Usage in server.js:
//   app.use(errorHandler);   ← registered AFTER all routes
// ============================================================

/**
 * errorHandler
 *
 * @param {Error}    err  - The error object (or anything passed to next())
 * @param {Request}  req  - Express request
 * @param {Response} res  - Express response
 * @param {Function} next - Express next (required even if unused — 4-arg signature)
 */
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (res.headersSent) return next(err);

  const statusCode = err.statusCode
    || err.status
    || (err.name === 'ValidationError' || err.name === 'CastError' ? 400 : null)
    || (err.code === 11000 ? 409 : 500);

  if (statusCode >= 500) console.error('Unhandled API server error.');

  const response = {
    success: false,
    message: statusCode >= 500 ? 'Internal Server Error' : (err.message || 'Request failed'),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  };

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
