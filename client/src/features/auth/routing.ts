import type { User } from "./types";

export const getHomePath = (user: User) =>
  user.onboarding.step === "done" ? "/dashboard" : "/onboarding";
