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
  let statusCode = Number.isInteger(err.status) && err.status >= 400 && err.status <= 599 ? err.status : res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || "Internal Server Error";

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join("; ");
  } else if (err.name === "CastError" || err instanceof SyntaxError) {
    statusCode = 400;
    message = err.name === "CastError" ? `Invalid ${err.path}` : "Invalid JSON payload";
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "A record with that key already exists";
  }

  const response = {
    success: false,
    message,
  };
  if (process.env.NODE_ENV !== "production") response.stack = err.stack;

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
