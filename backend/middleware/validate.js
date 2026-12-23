import { ApiError } from "./error.js";

// Parses req[source] and stores the clean result on req.valid[source].
// Unknown keys are dropped, so clients cannot set fields such as `user`.
export const validate = (schema, source = "body") => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join(".") || source,
      message: issue.message,
    }));
    throw new ApiError(400, "Validation failed", errors);
  }
  req.valid = { ...req.valid, [source]: result.data };
  next();
};
