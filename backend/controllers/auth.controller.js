import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { ApiError } from "../middleware/error.js";

const session = (user) => ({
  token: jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  }),
  user: user.toPublic(),
});

export const register = async (req, res) => {
  const user = await User.create(req.valid.body);
  res.status(201).json(session(user));
};

export const login = async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.checkPassword(password))) {
    throw new ApiError(401, "Incorrect email or password");
  }
  res.json(session(user));
};

export const me = (req, res) => {
  res.json({ user: req.user.toPublic() });
};
