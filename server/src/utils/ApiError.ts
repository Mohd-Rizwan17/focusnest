export const ERROR_CODES = [
  "VALIDATION_ERROR",
  "HUMAN_CHECK_FAILED",
  "UNAUTHORIZED",
  "TOKEN_EXPIRED",
  "INVALID_CREDENTIALS",
  "REFRESH_INVALID",
  "RECOVERY_FAILED",
  "FORBIDDEN",
  "NOT_ROOM_MEMBER",
  "NOT_ROOM_OWNER",
  "ROOM_FULL",
  "PLAN_LIMIT_REACHED",
  "COOLDOWN_ACTIVE",
  "ONBOARDING_REQUIRED",
  "UNDERAGE",
  "SCHOOL_NOT_SUPPORTED_YET",
  "NOT_FOUND",
  "ROOM_NOT_FOUND",
  "JOIN_REQUEST_NOT_FOUND",
  "EMAIL_TAKEN",
  "USERNAME_TAKEN",
  "JOIN_REQUEST_PENDING",
  "AI_ALREADY_ANSWERED",
  "TIMER_BUSY",
  "TIMER_BAD_STATE",
  "CONFLICT",
  "RATE_LIMITED",
  "AI_LIMIT_REACHED",
  "CHAT_TOO_FAST",
  "CHAT_SLOW_MODE",
  "AI_UNAVAILABLE",
  "INTERNAL_ERROR",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ErrorDetail {
  field: string;
  message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details: ErrorDetail[];

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    details: ErrorDetail[] = [],
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
