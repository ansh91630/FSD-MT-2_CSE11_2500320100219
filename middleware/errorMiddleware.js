/**
 * Handle requests to undefined routes (404 Not Found).
 */
const notFound = (req, res, next) => {
  const error = new Error(`Route not found - ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

/**
 * Centralized Express error-handling middleware.
 * Translates Mongoose, JSON parsing, and application errors into clean JSON responses
 * without exposing sensitive database credentials or internal details.
 */
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode =
    err.statusCode || (res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || "Internal server error";
  let errors;

  // Invalid JSON syntax in request body
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    statusCode = 400;
    message = "Invalid JSON format in request body";
  }

  // Invalid MongoDB ObjectId or field type cast
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path} format`;
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    errors = Object.values(err.errors).map((item) => item.message);
    message = errors.join(". ");
  }

  // MongoDB duplicate key error (unique index violation)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = err.keyValue
      ? Object.keys(err.keyValue)[0]
      : "field";
    message = `Duplicate value for ${duplicateField}. Please use a unique value.`;
  }

  // Never leak internal error details for 5xx server failures
  if (statusCode >= 500) {
    console.error("Server Error:", err.message);
    message = "Internal server error";
  }

  const response = {
    success: false,
    message,
  };

  if (errors) {
    response.errors = errors;
  }

  res.status(statusCode).json(response);
};

module.exports = {
  notFound,
  errorHandler,
};
