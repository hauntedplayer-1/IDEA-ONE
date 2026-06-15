/**
 * errorHandler — Global Express error-handling middleware.
 *
 * Centralises all error responses so every engine (Study, Campus,
 * Unacademy) returns a consistent JSON shape:
 *   { success: false, message: "...", stack: "..." (dev only) }
 *
 * Usage: mount AFTER all route definitions in server.js
 *   app.use(errorHandler);
 */
const errorHandler = (err, req, res, next) => {
  const statusCode = res.statusCode !== 200 ? res.statusCode : 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    stack: process.env.NODE_ENV === "production" ? undefined : err.stack,
  });
};

module.exports = errorHandler;
