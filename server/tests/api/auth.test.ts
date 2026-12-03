import jwt from "jsonwebtoken";
import request from "supertest";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { app } from "../../src/app";
import { env } from "../../src/config/env";
import { RefreshToken } from "../../src/models/RefreshToken";
import { User } from "../../src/models/User";
import { verifyHumanToken } from "../../src/services/turnstile.service";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/db";
import { refreshCookieOf, signupBody } from "../helpers/auth";

vi.mock("../../src/services/turnstile.service", () => ({
  verifyHumanToken: vi.fn().mockResolvedValue(true),
}));

const signup = (overrides: Record<string, unknown> = {}) =>
  request(app).post("/api/v1/auth/signup").send(signupBody(overrides));

beforeAll(connectTestDb);
afterAll(disconnectTestDb);
beforeEach(async () => {
  await clearTestDb();
  vi.mocked(verifyHumanToken).mockResolvedValue(true);
});

describe("POST /auth/signup", () => {
  it("creates the account and returns a token, user and an httpOnly refresh cookie", async () => {
    const res = await signup();

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({
      name: "Mohd Rizwan",
      username: "rizwan_dev",
      email: "rizwan@college.edu",
      plan: "free",
      onboarding: { step: "role" },
    });

    const cookie = (res.headers["set-cookie"] as unknown as string[])[0]!;
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Path=/api/v1/auth");
    expect(cookie).toContain("SameSite=Lax");
  });

  it("never returns hashes or the date of birth, and stores hashes not plain text", async () => {
    const res = await signup();
    const body = JSON.stringify(res.body);

    expect(body).not.toContain("passwordHash");
    expect(body).not.toContain("securityAnswerHash");
    expect(body).not.toContain("password123");

    const stored = await User.findOne({ email: "rizwan@college.edu" }).select(
      "+passwordHash +securityAnswerHash",
    );
    expect(stored?.passwordHash).not.toBe("password123");
    expect(stored?.securityAnswerHash).not.toContain("city public school");
  });

  it("returns VALIDATION_ERROR with the field when passwords do not match", async () => {
    const res = await signup({ confirmPassword: "different1" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details).toEqual([
      { field: "confirmPassword", message: "Passwords do not match" },
    ]);
  });

  it("rejects a duplicate email and a duplicate username with specific codes", async () => {
    await signup();

    const sameEmail = await signup({ username: "other_name" });
    expect(sameEmail.status).toBe(409);
    expect(sameEmail.body.error.code).toBe("EMAIL_TAKEN");

    const sameUsername = await signup({ email: "other@college.edu" });
    expect(sameUsername.status).toBe(409);
    expect(sameUsername.body.error.code).toBe("USERNAME_TAKEN");
  });

  it("treats email and username case-insensitively", async () => {
    await signup();

    const res = await signup({
      email: "RIZWAN@COLLEGE.EDU",
      username: "other_name",
    });
    expect(res.body.error.code).toBe("EMAIL_TAKEN");
  });

  it("rejects the account when the human check fails and creates nothing", async () => {
    vi.mocked(verifyHumanToken).mockResolvedValueOnce(false);

    const res = await signup();

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("HUMAN_CHECK_FAILED");
    expect(await User.countDocuments()).toBe(0);
  });
});

describe("POST /auth/login", () => {
  beforeEach(async () => {
    await signup();
  });

  it("logs in with email or username", async () => {
    const byEmail = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: "Rizwan@College.edu", password: "password123" });
    expect(byEmail.status).toBe(200);
    expect(byEmail.body.data.accessToken).toEqual(expect.any(String));

    const byUsername = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: "rizwan_dev", password: "password123" });
    expect(byUsername.status).toBe(200);
    expect(byUsername.headers["set-cookie"]).toBeDefined();
  });

  it("gives the same error for a wrong password and an unknown account", async () => {
    const wrongPassword = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: "rizwan_dev", password: "wrong-password" });
    const unknownUser = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: "nobody@college.edu", password: "password123" });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownUser.body);
    expect(wrongPassword.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("does not treat an operator object as an identifier", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: { $ne: "x" }, password: "password123" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("refresh and logout", () => {
  it("rotates the refresh token and returns a new access token", async () => {
    const first = refreshCookieOf(await signup());

    const res = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", first);

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(res.body.data.user.username).toBe("rizwan_dev");
    expect(refreshCookieOf(res)).not.toBe(first);
  });

  it("rejects a missing cookie with REFRESH_INVALID", async () => {
    const res = await request(app).post("/api/v1/auth/refresh");

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("REFRESH_INVALID");
  });

  it("revokes the whole family when an old refresh token is reused", async () => {
    const first = refreshCookieOf(await signup());
    const rotated = refreshCookieOf(
      await request(app).post("/api/v1/auth/refresh").set("Cookie", first),
    );

    const reuse = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", first);
    expect(reuse.status).toBe(401);
    expect(reuse.body.error.code).toBe("REFRESH_INVALID");

    const afterReuse = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", rotated);
    expect(afterReuse.status).toBe(401);
    expect(await RefreshToken.countDocuments({ revokedAt: null })).toBe(0);
  });

  it("allows two refreshes at the same time for only one of them", async () => {
    const first = refreshCookieOf(await signup());

    const [a, b] = await Promise.all([
      request(app).post("/api/v1/auth/refresh").set("Cookie", first),
      request(app).post("/api/v1/auth/refresh").set("Cookie", first),
    ]);

    expect(
      [a.status, b.status].filter((status) => status === 200),
    ).toHaveLength(1);
  });

  it("logout revokes the token, clears the cookie, and refresh then fails", async () => {
    const cookie = refreshCookieOf(await signup());

    const out = await request(app)
      .post("/api/v1/auth/logout")
      .set("Cookie", cookie);
    expect(out.status).toBe(204);
    expect((out.headers["set-cookie"] as unknown as string[])[0]).toContain(
      "fn_refresh=;",
    );

    const res = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", cookie);
    expect(res.status).toBe(401);
  });

  it("logout without a cookie still succeeds", async () => {
    expect((await request(app).post("/api/v1/auth/logout")).status).toBe(204);
  });
});

describe("GET /users/me", () => {
  it("returns the user and plan limits for a valid token", async () => {
    const { body } = await signup();

    const res = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${body.data.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe("rizwan@college.edu");
    expect(res.body.data.limits).toEqual({
      plan: "free",
      aiPerDay: 5,
      activeRooms: 3,
      notes: 50,
    });
  });

  it("returns UNAUTHORIZED without a token and TOKEN_EXPIRED for an expired one", async () => {
    const none = await request(app).get("/api/v1/users/me");
    expect(none.status).toBe(401);
    expect(none.body.error.code).toBe("UNAUTHORIZED");

    const { body } = await signup();
    const expired = jwt.sign({}, env.JWT_ACCESS_SECRET, {
      subject: body.data.user.id,
      expiresIn: -10,
    });
    const res = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${expired}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("TOKEN_EXPIRED");
  });

  it("does not accept a refresh token as an access token", async () => {
    const cookie = refreshCookieOf(await signup());
    const refreshToken = cookie.replace("fn_refresh=", "");

    const res = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${refreshToken}`);
    expect(res.status).toBe(401);
  });
});

describe("GET /auth/username-available", () => {
  it("reports taken and free usernames", async () => {
    await signup();

    const taken = await request(app)
      .get("/api/v1/auth/username-available")
      .query({ u: "Rizwan_Dev" });
    const free = await request(app)
      .get("/api/v1/auth/username-available")
      .query({ u: "someone_new" });
    const invalid = await request(app)
      .get("/api/v1/auth/username-available")
      .query({ u: "x" });

    expect(taken.body.data.available).toBe(false);
    expect(free.body.data.available).toBe(true);
    expect(invalid.status).toBe(400);
  });
});
