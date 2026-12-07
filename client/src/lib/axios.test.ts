import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeUser } from "../test/fixtures";
import { api, setAuthFailureHandler } from "./axios";
import { getAccessToken, setAccessToken } from "./tokenStore";

const original = api.defaults.adapter;
const calls: string[] = [];

const reply = (config: InternalAxiosRequestConfig, status: number, data: unknown) => {
  const response = { data, status, statusText: "", headers: {}, config };
  return status < 400
    ? Promise.resolve(response)
    : Promise.reject(new AxiosError("fail", "ERR_BAD_REQUEST", config, null, response));
};

const fail = (code: string) => ({ success: false, error: { code, message: "m", details: [] } });

const installAdapter = (refreshOk: boolean): AxiosAdapter => {
  const adapter: AxiosAdapter = async (config) => {
    const auth = String(config.headers.Authorization ?? "");
    calls.push(`${config.url} ${auth}`.trim());

    if (config.url === "/auth/refresh") {
      return refreshOk
        ? reply(config, 200, { success: true, data: { accessToken: "new", user: makeUser() } })
        : reply(config, 401, fail("REFRESH_INVALID"));
    }
    if (config.url === "/forbidden") return reply(config, 401, fail("UNAUTHORIZED"));
    return auth === "Bearer new"
      ? reply(config, 200, { success: true, data: { ok: true } })
      : reply(config, 401, fail("TOKEN_EXPIRED"));
  };
  api.defaults.adapter = adapter;
  return adapter;
};

beforeEach(() => {
  calls.length = 0;
  setAccessToken("old");
});

afterEach(() => {
  api.defaults.adapter = original;
  setAccessToken(null);
  setAuthFailureHandler(() => {});
});

describe("auth interceptor", () => {
  it("refreshes once for parallel expired requests and retries them with the new token", async () => {
    installAdapter(true);

    const [a, b] = await Promise.all([api.get("/a"), api.get("/b")]);

    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(calls.filter((call) => call.startsWith("/auth/refresh"))).toHaveLength(1);
    expect(calls).toContain("/a Bearer new");
    expect(calls).toContain("/b Bearer new");
    expect(getAccessToken()).toBe("new");
  });

  it("clears the token and calls the failure handler when refresh fails", async () => {
    installAdapter(false);
    const onFailure = vi.fn();
    setAuthFailureHandler(onFailure);

    await expect(api.get("/a")).rejects.toMatchObject({ response: { status: 401 } });

    expect(onFailure).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
  });

  it("does not try to refresh for other 401 errors", async () => {
    installAdapter(true);

    await expect(api.get("/forbidden")).rejects.toBeDefined();

    expect(calls.some((call) => call.startsWith("/auth/refresh"))).toBe(false);
  });
});
