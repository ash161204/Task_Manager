export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export const notFound = (req) => {
  throw new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`);
};

// Express identifies error handlers by their four arguments.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(409).json({ message: "An account with this email already exists" });
  }

  // ApiError and Express body-parser errors both carry a 4xx status.
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) {
    console.error(err);
    return res.status(500).json({ message: "Something went wrong" });
  }

  const message = err.type === "entity.parse.failed" ? "Request body is not valid JSON" : err.message;
  res.status(status).json({ message, errors: err.errors });
};
