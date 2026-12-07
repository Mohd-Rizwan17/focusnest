import axios from "axios";
import type { ApiErrorBody, ApiSuccess, AuthData } from "../features/auth/types";
import { getAccessToken, setAccessToken } from "./tokenStore";

declare module "axios" {
  interface AxiosRequestConfig {
    skipAuthRefresh?: boolean;
    _retried?: boolean;
  }
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

let authFailureHandler: () => void = () => {};
export const setAuthFailureHandler = (handler: () => void) => {
  authFailureHandler = handler;
};

let refreshInFlight: Promise<AuthData> | null = null;

// Ek hi waqt par kitni bhi requests expire ho jayein, refresh sirf ek baar hota hai
export function refreshSession(): Promise<AuthData> {
  refreshInFlight ??= api
    .post<ApiSuccess<AuthData>>("/auth/refresh", null, { skipAuthRefresh: true })
    .then(({ data }) => {
      setAccessToken(data.data.accessToken);
      return data.data;
    })
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError<ApiErrorBody>(error)) throw error;

    const original = error.config;
    const isExpired =
      error.response?.status === 401 && error.response.data?.error?.code === "TOKEN_EXPIRED";

    if (!original || !isExpired || original._retried || original.skipAuthRefresh) throw error;

    original._retried = true;
    try {
      await refreshSession();
    } catch {
      setAccessToken(null);
      authFailureHandler();
      throw error;
    }
    return api(original);
  },
);
