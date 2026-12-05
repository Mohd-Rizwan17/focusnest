import type { Request, RequestHandler } from "express";
import { REFRESH_COOKIE_NAME } from "../config/auth";
import * as authService from "../services/auth.service";
import * as recoveryService from "../services/recovery.service";
import type {
  LoginInput,
  RecoveryQuestionInput,
  RecoveryResetInput,
  SignupInput,
} from "../validators/auth";
import { usernameQuerySchema } from "../validators/auth";
import { ApiError } from "../utils/ApiError";
import { clearRefreshCookie, setRefreshCookie } from "../utils/cookies";

const contextOf = (req: Request) => ({
  ip: req.ip,
  userAgent: req.get("user-agent"),
});
const refreshTokenOf = (req: Request): string | undefined =>
  req.cookies?.[REFRESH_COOKIE_NAME];

export const signup: RequestHandler = async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.signup(
    req.body as SignupInput,
    contextOf(req),
  );
  setRefreshCookie(res, refreshToken);
  res.status(201).json({ success: true, data: { user, accessToken } });
};

export const login: RequestHandler = async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.login(
    req.body as LoginInput,
    contextOf(req),
  );
  setRefreshCookie(res, refreshToken);
  res.json({ success: true, data: { user, accessToken } });
};

export const refresh: RequestHandler = async (req, res) => {
  try {
    const { user, accessToken, refreshToken } = await authService.refresh(
      refreshTokenOf(req),
      contextOf(req),
    );
    setRefreshCookie(res, refreshToken);
    res.json({ success: true, data: { user, accessToken } });
  } catch (err) {
    if (err instanceof ApiError && err.code === "REFRESH_INVALID")
      clearRefreshCookie(res);
    throw err;
  }
};

export const logout: RequestHandler = async (req, res) => {
  await authService.logout(refreshTokenOf(req));
  clearRefreshCookie(res);
  res.status(204).end();
};

export const usernameAvailable: RequestHandler = async (req, res) => {
  const { u } = usernameQuerySchema.parse(req.query);
  res.json({
    success: true,
    data: { available: await authService.isUsernameAvailable(u) },
  });
};

export const recoveryQuestion: RequestHandler = async (req, res) => {
  const { identifier } = req.body as RecoveryQuestionInput;
  res.json({
    success: true,
    data: await recoveryService.getRecoveryQuestion(identifier),
  });
};

export const recoveryReset: RequestHandler = async (req, res) => {
  await recoveryService.resetPassword(req.body as RecoveryResetInput);
  clearRefreshCookie(res);
  res.json({ success: true, data: { reset: true } });
};
