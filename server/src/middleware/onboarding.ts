import type { RequestHandler } from "express";
import { User } from "../models/User";
import { ApiError } from "../utils/ApiError";
import { getAuthUserId } from "./auth";

// requireAuth ke baad lagana
export const requireOnboarded: RequestHandler = async (req, _res, next) => {
  const user = await User.findById(getAuthUserId(req)).select(
    "onboarding.step",
  );
  if (!user) throw new ApiError(401, "UNAUTHORIZED", "Login required");
  if (user.onboarding?.step !== "done") {
    throw new ApiError(403, "ONBOARDING_REQUIRED", "Complete onboarding first");
  }
  next();
};
