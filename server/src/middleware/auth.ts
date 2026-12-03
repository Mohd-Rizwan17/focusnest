import type { Request, RequestHandler } from "express";
import { ApiError } from "../utils/ApiError";
import { verifyAccessToken } from "../utils/tokens";

export const requireAuth: RequestHandler = (req, _res, next) => {
  const [scheme, token] = req.get("authorization")?.split(" ") ?? [];
  if (scheme !== "Bearer" || !token) {
    throw new ApiError(401, "UNAUTHORIZED", "Login required");
  }
  req.auth = { userId: verifyAccessToken(token) };
  next();
};

export function getAuthUserId(req: Request): string {
  if (!req.auth) throw new ApiError(401, "UNAUTHORIZED", "Login required");
  return req.auth.userId;
}
