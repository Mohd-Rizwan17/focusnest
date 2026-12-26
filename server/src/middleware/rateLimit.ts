import type { Request } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { env } from "../config/env";
import { RATE_LIMITS } from "../config/limits";
import { ApiError } from "../utils/ApiError";

interface LimiterOptions {
  windowMs: number;
  max: number;
  skip?: () => boolean;
  skipSuccessfulRequests?: boolean;
  keyGenerator?: (req: Request) => string;
}

export const createRateLimiter = ({
  windowMs,
  max,
  skip,
  skipSuccessfulRequests,
  keyGenerator,
}: LimiterOptions) =>
  rateLimit({
    windowMs,
    limit: max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip,
    skipSuccessfulRequests,
    keyGenerator,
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

// Ek hi account par guess karne wale ko roko, doosre accounts ko nahi
export const recoveryKey = (req: Request): string => {
  const identifier =
    typeof req.body?.identifier === "string" ? req.body.identifier : "";
  return `${ipKeyGenerator(req.ip ?? "")}:${identifier}`;
};

const skipInTests = () => env.NODE_ENV === "test";

export const globalLimiter = createRateLimiter({
  ...RATE_LIMITS.global,
  skip: skipInTests,
});
export const authLimiter = createRateLimiter({
  ...RATE_LIMITS.auth,
  skip: skipInTests,
});
export const recoveryLimiter = createRateLimiter({
  ...RATE_LIMITS.recovery,
  skip: skipInTests,
  skipSuccessfulRequests: true,
  keyGenerator: recoveryKey,
});
// requireAuth ke baad lagana, limit user ke hisaab se
export const joinCodeLimiter = createRateLimiter({
  ...RATE_LIMITS.joinCode,
  skip: skipInTests,
  keyGenerator: (req) => req.auth?.userId ?? ipKeyGenerator(req.ip ?? ""),
});
