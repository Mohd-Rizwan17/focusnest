import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { ACCESS_TTL_SECONDS, REFRESH_TTL_SECONDS } from "../config/auth";
import { ApiError } from "./ApiError";

const ALGORITHM = "HS256";

export function signAccessToken(userId: string): string {
  return jwt.sign({}, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: ACCESS_TTL_SECONDS,
    algorithm: ALGORITHM,
  });
}

export function verifyAccessToken(token: string): string {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: [ALGORITHM],
    });
    if (typeof payload === "string" || typeof payload.sub !== "string") {
      throw new ApiError(401, "UNAUTHORIZED", "Invalid token");
    }
    return payload.sub;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof jwt.TokenExpiredError) {
      throw new ApiError(401, "TOKEN_EXPIRED", "Access token expired");
    }
    throw new ApiError(401, "UNAUTHORIZED", "Invalid token");
  }
}

export function signRefreshToken(userId: string, family: string): string {
  return jwt.sign(
    { fam: family, jti: crypto.randomUUID() },
    env.JWT_REFRESH_SECRET,
    {
      subject: userId,
      expiresIn: REFRESH_TTL_SECONDS,
      algorithm: ALGORITHM,
    },
  );
}

export function verifyRefreshToken(token: string): {
  userId: string;
  family: string;
} {
  try {
    const payload = jwt.verify(token, env.JWT_REFRESH_SECRET, {
      algorithms: [ALGORITHM],
    });
    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      typeof payload.fam !== "string"
    ) {
      throw new Error("bad payload");
    }
    return { userId: payload.sub, family: payload.fam };
  } catch {
    throw new ApiError(401, "REFRESH_INVALID", "Refresh token invalid");
  }
}

export const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");
