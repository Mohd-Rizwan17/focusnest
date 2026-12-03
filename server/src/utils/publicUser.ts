import type { UserDoc } from "../models/User";

export function toPublicUser(user: UserDoc) {
  return {
    id: user.id as string,
    name: user.name,
    username: user.username,
    email: user.email,
    plan: user.plan,
    dailyGoalMin: user.dailyGoalMin,
    settings: {
      showInLeaderboard: user.settings?.showInLeaderboard ?? true,
      theme: user.settings?.theme ?? "system",
    },
    stats: {
      currentStreak: user.stats?.currentStreak ?? 0,
      longestStreak: user.stats?.longestStreak ?? 0,
    },
    onboarding: { step: user.onboarding?.step ?? "role" },
    profile: {
      role: user.profile?.role ?? null,
      institutionName: user.profile?.institutionName ?? null,
      classLevel: user.profile?.classLevel ?? null,
      course: user.profile?.course ?? null,
      year: user.profile?.year ?? null,
      purposes: user.profile?.purposes ?? [],
    },
    cooldownUntil: user.cooldownUntil ?? null,
    createdAt: user.createdAt,
  };
}

export type PublicUser = ReturnType<typeof toPublicUser>;
