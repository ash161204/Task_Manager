import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { ApiError } from "./error.js";

export const requireAuth = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  if (scheme !== "Bearer" || !token) {
    throw new ApiError(401, "Authentication required");
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    throw new ApiError(401, "Invalid or expired token");
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, "Invalid or expired token");

  req.user = user;
  next();
};
