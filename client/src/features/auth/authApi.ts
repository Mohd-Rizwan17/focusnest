import { api, refreshSession } from "../../lib/axios";
import type {
  ApiSuccess,
  AuthData,
  LoginPayload,
  MeData,
  OnboardingPayload,
  RecoveryQuestion,
  RecoveryResetPayload,
  SignupPayload,
  User,
} from "./types";

export const signup = async (payload: SignupPayload) =>
  (await api.post<ApiSuccess<AuthData>>("/auth/signup", payload)).data.data;

export const login = async (payload: LoginPayload) =>
  (await api.post<ApiSuccess<AuthData>>("/auth/login", payload)).data.data;

export const refresh = refreshSession;

export const logout = async () => {
  await api.post("/auth/logout", null, { skipAuthRefresh: true });
};

export const getMe = async () => (await api.get<ApiSuccess<MeData>>("/users/me")).data.data;

export const isUsernameAvailable = async (username: string) =>
  (
    await api.get<ApiSuccess<{ available: boolean }>>("/auth/username-available", {
      params: { u: username },
    })
  ).data.data.available;

export const getRecoveryQuestion = async (identifier: string) =>
  (await api.post<ApiSuccess<RecoveryQuestion>>("/auth/recovery/question", { identifier })).data
    .data;

export const resetPassword = async (payload: RecoveryResetPayload) => {
  await api.post("/auth/recovery/reset", payload);
};

export const submitOnboardingStep = async (payload: OnboardingPayload) =>
  (await api.patch<ApiSuccess<{ user: User }>>("/users/me/onboarding", payload)).data.data.user;
