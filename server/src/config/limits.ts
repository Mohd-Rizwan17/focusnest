export const PLAN_LIMITS = {
  free: { aiPerDay: 5, activeRooms: 3, notes: 50 },
  pro: { aiPerDay: 100, activeRooms: 20, notes: 1000 },
} as const;

export type Plan = keyof typeof PLAN_LIMITS;

export const getLimits = (plan: Plan) => PLAN_LIMITS[plan];

const FIFTEEN_MIN_MS = 15 * 60 * 1000;

export const RATE_LIMITS = {
  global: { windowMs: FIFTEEN_MIN_MS, max: 100 },
  auth: { windowMs: FIFTEEN_MIN_MS, max: 10 },
  joinCode: { windowMs: FIFTEEN_MIN_MS, max: 20 },
  recovery: { windowMs: FIFTEEN_MIN_MS, max: 5 },
  aiBurstPerMin: 3,
} as const;

export const ROOM_LIMITS = {
  maxMembers: 12,
  maxPendingRequestsPerRoom: 20,
  maxPendingRequestsPerUser: 5,
  joinRequestTtlMin: 10,
  longFocusMin: 60,
  minBreakMinForLongFocus: 5,
} as const;

export const CHAT_LIMITS = {
  historyLimit: 100,
  maxBodyLength: 500,
  minGapMs: 1000,
  slowModeGapMs: 4000,
  slowModeMs: 30_000,
} as const;

export const PRESENCE_CHECK = {
  minFocusMin: 60,
  everyMin: [20, 30],
  windowSec: 15,
  cooldownMin: 30,
  maxMissesPerDay: 3,
} as const;

export const STREAK_MIN_MS = 10 * 60 * 1000;
