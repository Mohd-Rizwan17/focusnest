import { beforeEach, describe, expect, it, vi } from "vitest";
import { createAppStore } from "../../app/store";
import { getAccessToken, setAccessToken } from "../../lib/tokenStore";
import { apiError, makeUser } from "../../test/fixtures";
import * as authApi from "./authApi";
import { bootstrapAuth, login, logout, sessionExpired, submitOnboarding } from "./authSlice";

vi.mock("./authApi");

beforeEach(() => {
  vi.resetAllMocks();
  setAccessToken(null);
});

describe("authSlice", () => {
  it("bootstrap restores the session from the refresh cookie", async () => {
    vi.mocked(authApi.refresh).mockResolvedValue({ user: makeUser(), accessToken: "t" });
    const store = createAppStore();

    await store.dispatch(bootstrapAuth());

    expect(store.getState().auth.status).toBe("authenticated");
    expect(store.getState().auth.user?.username).toBe("rizwan_dev");
  });

  it("bootstrap marks the user signed out when there is no valid cookie", async () => {
    vi.mocked(authApi.refresh).mockRejectedValue(apiError("REFRESH_INVALID", 401));
    const store = createAppStore();

    await store.dispatch(bootstrapAuth());

    expect(store.getState().auth).toEqual({ status: "unauthenticated", user: null });
  });

  it("bootstrap runs only once, even if dispatched twice (React StrictMode)", async () => {
    vi.mocked(authApi.refresh).mockResolvedValue({ user: makeUser(), accessToken: "t" });
    const store = createAppStore();

    await Promise.all([store.dispatch(bootstrapAuth()), store.dispatch(bootstrapAuth())]);

    expect(authApi.refresh).toHaveBeenCalledTimes(1);
  });

  it("login keeps the access token in memory and stores the user", async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: makeUser(), accessToken: "token-1" });
    const store = createAppStore();

    await store.dispatch(login({ identifier: "rizwan_dev", password: "password123" }));

    expect(getAccessToken()).toBe("token-1");
    expect(JSON.stringify(store.getState())).not.toContain("token-1");
    expect(window.localStorage.length).toBe(0);
  });

  it("failed login returns the parsed error and stays signed out", async () => {
    vi.mocked(authApi.login).mockRejectedValue(apiError("INVALID_CREDENTIALS", 401));
    const store = createAppStore();

    const result = await store.dispatch(login({ identifier: "x", password: "y" }));

    expect(login.rejected.match(result) && result.payload?.code).toBe("INVALID_CREDENTIALS");
    expect(store.getState().auth.user).toBeNull();
  });

  it("logout clears the token even when the request fails", async () => {
    vi.mocked(authApi.logout).mockRejectedValue(new Error("network"));
    setAccessToken("token-1");
    const store = createAppStore({ auth: { status: "authenticated", user: makeUser() } });

    await store.dispatch(logout());

    expect(getAccessToken()).toBeNull();
    expect(store.getState().auth.status).toBe("unauthenticated");
  });

  it("sessionExpired signs the user out", () => {
    const store = createAppStore({ auth: { status: "authenticated", user: makeUser() } });

    store.dispatch(sessionExpired());

    expect(store.getState().auth).toEqual({ status: "unauthenticated", user: null });
  });

  it("submitOnboarding replaces the stored user with the server's version", async () => {
    const updated = makeUser({ onboarding: { step: "details" } });
    vi.mocked(authApi.submitOnboardingStep).mockResolvedValue(updated);
    const store = createAppStore({ auth: { status: "authenticated", user: makeUser() } });

    await store.dispatch(submitOnboarding({ step: "role", role: "college" }));

    expect(store.getState().auth.user?.onboarding.step).toBe("details");
  });

  it("submitOnboarding clears the access token when the account is removed for being underage", async () => {
    vi.mocked(authApi.submitOnboardingStep).mockRejectedValue(apiError("UNDERAGE", 403));
    setAccessToken("token-1");
    const store = createAppStore({ auth: { status: "authenticated", user: makeUser() } });

    const result = await store.dispatch(
      submitOnboarding({
        step: "details",
        institutionName: "ABC",
        course: "B.Com",
        dateOfBirth: "2015-01-01",
        purposes: ["skills"],
      }),
    );

    expect(submitOnboarding.rejected.match(result) && result.payload?.code).toBe("UNDERAGE");
    expect(getAccessToken()).toBeNull();
  });
});
