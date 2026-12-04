import type { RequestHandler } from "express";
import { getLimits } from "../config/limits";
import { User } from "../models/User";
import { getAuthUserId } from "../middleware/auth";
import { submitOnboardingStep } from "../services/onboarding.service";
import { ApiError } from "../utils/ApiError";
import { clearRefreshCookie } from "../utils/cookies";
import { toPublicUser } from "../utils/publicUser";
import type { OnboardingInput } from "../validators/onboarding";

export const me: RequestHandler = async (req, res) => {
  const user = await User.findById(getAuthUserId(req));
  if (!user) throw new ApiError(401, "UNAUTHORIZED", "Login required");

  const plan = user.plan === "pro" ? "pro" : "free";
  res.json({
    success: true,
    data: { user: toPublicUser(user), limits: { plan, ...getLimits(plan) } },
  });
};

export const updateOnboarding: RequestHandler = async (req, res) => {
  try {
    const user = await submitOnboardingStep(
      getAuthUserId(req),
      req.body as OnboardingInput,
    );
    res.json({ success: true, data: { user } });
  } catch (err) {
    if (err instanceof ApiError && err.code === "UNDERAGE")
      clearRefreshCookie(res);
    throw err;
  }
};
