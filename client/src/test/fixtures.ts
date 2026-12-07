import { AxiosError } from "axios";
import type { User } from "../features/auth/types";

export const makeUser = (overrides: Partial<User> = {}): User => ({
  id: "user-1",
  name: "Mohd Rizwan",
  username: "rizwan_dev",
  email: "rizwan@college.edu",
  plan: "free",
  dailyGoalMin: 120,
  settings: { showInLeaderboard: true, theme: "system" },
  stats: { currentStreak: 0, longestStreak: 0 },
  onboarding: { step: "role" },
  profile: {
    role: null,
    institutionName: null,
    classLevel: null,
    course: null,
    year: null,
    purposes: [],
  },
  cooldownUntil: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  ...overrides,
});

export const apiError = (
  code: string,
  status = 400,
  details: { field: string; message: string }[] = [],
) =>
  new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: {} as never,
    data: { success: false, error: { code, message: "server message", details } },
  });
