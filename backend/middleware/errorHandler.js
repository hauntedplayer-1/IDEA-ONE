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
  let statusCode = res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || "Internal Server Error";

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join("; ");
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "A record with that key already exists";
  }

  res.status(statusCode).json({
    success: false,
    message,
    stack: process.env.NODE_ENV === "production" ? undefined : err.stack,
  });
};

module.exports = errorHandler;
