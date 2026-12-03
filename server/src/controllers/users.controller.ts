import type { RequestHandler } from "express";
import { getLimits } from "../config/limits";
import { User } from "../models/User";
import { getAuthUserId } from "../middleware/auth";
import { ApiError } from "../utils/ApiError";
import { toPublicUser } from "../utils/publicUser";

export const me: RequestHandler = async (req, res) => {
  const user = await User.findById(getAuthUserId(req));
  if (!user) throw new ApiError(401, "UNAUTHORIZED", "Login required");

  const plan = user.plan === "pro" ? "pro" : "free";
  res.json({
    success: true,
    data: { user: toPublicUser(user), limits: { plan, ...getLimits(plan) } },
  });
};
