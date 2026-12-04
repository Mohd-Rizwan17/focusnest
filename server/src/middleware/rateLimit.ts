import rateLimit from "express-rate-limit";
import { env } from "../config/env";
import { RATE_LIMITS } from "../config/limits";
import { ApiError } from "../utils/ApiError";

interface LimiterOptions {
  windowMs: number;
  max: number;
  skip?: () => boolean;
}

export const createRateLimiter = ({ windowMs, max, skip }: LimiterOptions) =>
  rateLimit({
    windowMs,
    limit: max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip,
    handler: (_req, _res, next) => {
      next(
        new ApiError(
          429,
          "RATE_LIMITED",
          "Too many requests, please try again later",
        ),
      );
    },
  });

const skipInTests = () => env.NODE_ENV === "test";

export const globalLimiter = createRateLimiter({
  ...RATE_LIMITS.global,
  skip: skipInTests,
});
export const authLimiter = createRateLimiter({
  ...RATE_LIMITS.auth,
  skip: skipInTests,
});
