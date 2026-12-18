export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  plan: "free" | "pro";
  dailyGoalMin: number;
  settings: { showInLeaderboard: boolean; theme: "system" | "light" | "dark" };
  stats: { currentStreak: number; longestStreak: number };
  onboarding: { step: "role" | "details" | "terms" | "done" };
  profile: {
    role: "school" | "college" | "institute" | null;
    institutionName: string | null;
    classLevel: string | null;
    course: string | null;
    year: string | null;
    purposes: string[];
  };
  cooldownUntil: string | null;
  createdAt: string;
}

export interface PlanLimits {
  plan: "free" | "pro";
  aiPerDay: number;
  activeRooms: number;
  notes: number;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiErrorBody {
  success: false;
  error: { code: string; message: string; details?: { field: string; message: string }[] };
}

export interface AuthData {
  user: User;
  accessToken: string;
}

export interface MeData {
  user: User;
  limits: PlanLimits;
}

export interface SignupPayload {
  name: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  securityQuestionId: string;
  securityAnswer: string;
  humanToken: string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface RecoveryQuestion {
  questionId: string;
  question: string;
}

export interface RecoveryResetPayload {
  identifier: string;
  answer: string;
  newPassword: string;
}

export type OnboardingPayload =
  | { step: "role"; role: "college" | "institute" }
  | {
      step: "details";
      institutionName: string;
      course: string;
      year?: string;
      dateOfBirth: string;
      purposes: string[];
    }
  | { step: "terms"; acceptTerms: true; termsVersion: string };
