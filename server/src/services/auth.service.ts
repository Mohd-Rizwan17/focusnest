import crypto from "node:crypto";
import { REFRESH_TTL_SECONDS } from "../config/auth";
import { RefreshToken } from "../models/RefreshToken";
import { User } from "../models/User";
import type { LoginInput, SignupInput } from "../validators/auth";
import { ApiError } from "../utils/ApiError";
import {
  DUMMY_HASH,
  hashPassword,
  normalizeSecurityAnswer,
  verifyPassword,
} from "../utils/password";
import { toPublicUser } from "../utils/publicUser";
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/tokens";
import { verifyHumanToken } from "./turnstile.service";

export interface RequestContext {
  ip?: string;
  userAgent?: string;
}

async function issueSession(
  userId: string,
  ctx: RequestContext,
  family: string = crypto.randomUUID(),
) {
  const accessToken = signAccessToken(userId);
  const refreshToken = signRefreshToken(userId, family);

  await RefreshToken.create({
    userId,
    tokenHash: hashToken(refreshToken),
    family,
    expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
    userAgent: ctx.userAgent?.slice(0, 200),
  });

  return { accessToken, refreshToken };
}

function isDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    (err as { code?: number }).code === 11000
  );
}

export async function signup(input: SignupInput, ctx: RequestContext) {
  if (!(await verifyHumanToken(input.humanToken, ctx.ip))) {
    throw new ApiError(400, "HUMAN_CHECK_FAILED", "Human check failed");
  }

  const [emailTaken, usernameTaken] = await Promise.all([
    User.exists({ email: input.email }),
    User.exists({ username: input.username }),
  ]);
  if (emailTaken)
    throw new ApiError(409, "EMAIL_TAKEN", "Email already in use");
  if (usernameTaken)
    throw new ApiError(409, "USERNAME_TAKEN", "Username already in use");

  const [passwordHash, securityAnswerHash] = await Promise.all([
    hashPassword(input.password),
    hashPassword(normalizeSecurityAnswer(input.securityAnswer)),
  ]);

  try {
    const user = await User.create({
      name: input.name,
      username: input.username,
      email: input.email,
      passwordHash,
      securityQuestionId: input.securityQuestionId,
      securityAnswerHash,
    });
    const tokens = await issueSession(user.id, ctx);
    return { user: toPublicUser(user), ...tokens };
  } catch (err) {
    if (isDuplicateKeyError(err))
      throw new ApiError(409, "CONFLICT", "Account already exists");
    throw err;
  }
}

export async function login(input: LoginInput, ctx: RequestContext) {
  const filter = input.identifier.includes("@")
    ? { email: input.identifier }
    : { username: input.identifier };
  const user = await User.findOne(filter).select("+passwordHash");

  const passwordOk = await verifyPassword(
    input.password,
    user?.passwordHash ?? DUMMY_HASH,
  );
  if (!user || !passwordOk) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "Wrong email or password");
  }

  const tokens = await issueSession(user.id, ctx);
  return { user: toPublicUser(user), ...tokens };
}

export async function refresh(
  rawToken: string | undefined,
  ctx: RequestContext,
) {
  if (!rawToken)
    throw new ApiError(401, "REFRESH_INVALID", "Refresh token missing");

  const { userId, family } = verifyRefreshToken(rawToken);
  const tokenHash = hashToken(rawToken);

  const revokedNow = await RefreshToken.findOneAndUpdate(
    { tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );

  if (!revokedNow) {
    // Token pehle hi use ho chuka hai: chori ka shak, poori family band
    const alreadyUsed = await RefreshToken.exists({ tokenHash });
    if (alreadyUsed) {
      await RefreshToken.updateMany(
        { family, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
    }
    throw new ApiError(401, "REFRESH_INVALID", "Refresh token invalid");
  }

  const user = await User.findById(userId);
  if (!user)
    throw new ApiError(401, "REFRESH_INVALID", "Refresh token invalid");

  const tokens = await issueSession(user.id, ctx, family);
  return { user: toPublicUser(user), ...tokens };
}

export async function logout(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  await RefreshToken.updateOne(
    { tokenHash: hashToken(rawToken), revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  return !(await User.exists({ username }));
}
