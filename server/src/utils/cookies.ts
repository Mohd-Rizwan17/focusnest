import type { CookieOptions, Response } from "express";
import { env } from "../config/env";
import {
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
  REFRESH_TTL_SECONDS,
} from "../config/auth";

const baseOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: env.COOKIE_SAMESITE,
  path: REFRESH_COOKIE_PATH,
  ...(env.COOKIE_DOMAIN && { domain: env.COOKIE_DOMAIN }),
});

export const setRefreshCookie = (res: Response, token: string) =>
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...baseOptions(),
    maxAge: REFRESH_TTL_SECONDS * 1000,
  });

export const clearRefreshCookie = (res: Response) =>
  res.clearCookie(REFRESH_COOKIE_NAME, baseOptions());
