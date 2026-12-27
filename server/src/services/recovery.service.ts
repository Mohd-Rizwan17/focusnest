import crypto from "node:crypto";
import { env } from "../config/env";
import {
  SECURITY_QUESTION_IDS,
  SECURITY_QUESTIONS,
  type SecurityQuestionId,
} from "../config/securityQuestions";
import { RefreshToken } from "../models/RefreshToken";
import { User } from "../models/User";
import { ApiError } from "../utils/ApiError";
import {
  DUMMY_HASH,
  hashPassword,
  normalizeSecurityAnswer,
  verifyPassword,
} from "../utils/password";
import type { RecoveryResetInput } from "../validators/auth";
import { findUserByIdentifier } from "./user.service";

const isQuestionId = (id: string): id is SecurityQuestionId =>
  (SECURITY_QUESTION_IDS as readonly string[]).includes(id);

// Account na ho to bhi ek pakka sawaal dikhao (har baar wahi), taaki pata na chale account hai ya nahi
function decoyQuestionId(identifier: string): SecurityQuestionId {
  const digest = crypto
    .createHmac("sha256", env.JWT_ACCESS_SECRET)
    .update(identifier)
    .digest();
  return SECURITY_QUESTION_IDS[
    (digest[0] ?? 0) % SECURITY_QUESTION_IDS.length
  ]!;
}

export async function getRecoveryQuestion(identifier: string) {
  const user = await findUserByIdentifier(identifier);
  const storedId = user?.securityQuestionId;
  const questionId =
    storedId && isQuestionId(storedId) ? storedId : decoyQuestionId(identifier);

  return { questionId, question: SECURITY_QUESTIONS[questionId] };
}

export async function resetPassword({
  identifier,
  answer,
  newPassword,
}: RecoveryResetInput): Promise<void> {
  const user = await findUserByIdentifier(identifier).select(
    "+securityAnswerHash",
  );

  const answerOk = await verifyPassword(
    normalizeSecurityAnswer(answer),
    user?.securityAnswerHash ?? DUMMY_HASH,
  );
  if (!user || !answerOk) {
    throw new ApiError(401, "RECOVERY_FAILED", "Incorrect answer or account");
  }

  await User.updateOne(
    { _id: user._id },
    { $set: { passwordHash: await hashPassword(newPassword) } },
  );
  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}
