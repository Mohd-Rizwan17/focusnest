import express from "express";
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
import { requireAuth } from "../../src/middleware/auth";
import { errorHandler } from "../../src/middleware/error";
import { requireOnboarded } from "../../src/middleware/onboarding";
import { RefreshToken } from "../../src/models/RefreshToken";
import { User } from "../../src/models/User";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/db";
import { refreshCookieOf, signupBody } from "../helpers/auth";

vi.mock("../../src/services/turnstile.service", () => ({
  verifyHumanToken: vi.fn().mockResolvedValue(true),
}));

beforeAll(connectTestDb);
afterAll(disconnectTestDb);
beforeEach(clearTestDb);

async function newUser() {
  const res = await request(app).post("/api/v1/auth/signup").send(signupBody());
  return {
    token: res.body.data.accessToken as string,
    cookie: refreshCookieOf(res),
  };
}

const step = (token: string, body: Record<string, unknown>) =>
  request(app)
    .patch("/api/v1/users/me/onboarding")
    .set("Authorization", `Bearer ${token}`)
    .send(body);

const yearsAgo = (years: number, dayOffset = 0) => {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() - years);
  d.setUTCDate(d.getUTCDate() + dayOffset);
  return d.toISOString().slice(0, 10);
};

const details = (overrides: Record<string, unknown> = {}) => ({
  step: "details",
  institutionName: "ABC College",
  course: "B.Com",
  year: "2",
  dateOfBirth: "2004-03-14",
  purposes: ["exam-prep", "placement"],
  ...overrides,
});

const terms = (overrides: Record<string, unknown> = {}) => ({
  step: "terms",
  acceptTerms: true,
  termsVersion: "2026-11",
  ...overrides,
});

describe("onboarding steps", () => {
  it("walks role, details and terms to done", async () => {
    const { token } = await newUser();

    const role = await step(token, { step: "role", role: "college" });
    expect(role.status).toBe(200);
    expect(role.body.data.user.onboarding.step).toBe("details");
    expect(role.body.data.user.profile.role).toBe("college");

    const det = await step(token, details());
    expect(det.status).toBe(200);
    expect(det.body.data.user.onboarding.step).toBe("terms");
    expect(det.body.data.user.profile).toMatchObject({
      role: "college",
      institutionName: "ABC College",
      course: "B.Com",
      year: "2",
      purposes: ["exam-prep", "placement"],
    });
    expect(JSON.stringify(det.body)).not.toContain("2004-03-14");

    const done = await step(token, terms());
    expect(done.status).toBe(200);
    expect(done.body.data.user.onboarding.step).toBe("done");

    const stored = await User.findOne({ username: "rizwan_dev" }).select(
      "+dateOfBirth",
    );
    expect(stored?.termsVersion).toBe("2026-11");
    expect(stored?.termsAcceptedAt).toBeInstanceOf(Date);
    expect(stored?.onboarding?.completedAt).toBeInstanceOf(Date);
    expect(stored?.dateOfBirth?.toISOString().slice(0, 10)).toBe("2004-03-14");
  });

  it("requires a token", async () => {
    const res = await request(app)
      .patch("/api/v1/users/me/onboarding")
      .send({ step: "role", role: "college" });

    expect(res.status).toBe(401);
  });

  it("does not support school students yet and keeps the step unchanged", async () => {
    const { token } = await newUser();

    const res = await step(token, { step: "role", role: "school" });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("SCHOOL_NOT_SUPPORTED_YET");
    const me = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`);
    expect(me.body.data.user.onboarding.step).toBe("role");
  });

  it("does not allow skipping a step", async () => {
    const { token } = await newUser();

    const skipDetails = await step(token, details());
    expect(skipDetails.status).toBe(409);
    expect(skipDetails.body.error.code).toBe("CONFLICT");

    const skipTerms = await step(token, terms());
    expect(skipTerms.status).toBe(409);
  });

  it("allows editing an earlier step without moving back", async () => {
    const { token } = await newUser();
    await step(token, { step: "role", role: "college" });
    await step(token, details());

    const edited = await step(token, { step: "role", role: "institute" });

    expect(edited.status).toBe(200);
    expect(edited.body.data.user.profile.role).toBe("institute");
    expect(edited.body.data.user.onboarding.step).toBe("terms");
  });

  it("rejects any step after onboarding is done", async () => {
    const { token } = await newUser();
    await step(token, { step: "role", role: "college" });
    await step(token, details());
    await step(token, terms());

    const res = await step(token, { step: "role", role: "institute" });

    expect(res.status).toBe(409);
  });
});

describe("details validation", () => {
  async function atDetailsStep(role: "college" | "institute" = "college") {
    const { token } = await newUser();
    await step(token, { step: "role", role });
    return token;
  }

  it("requires the year for college but not for institute", async () => {
    const college = await atDetailsStep("college");
    const missingYear = await step(college, details({ year: undefined }));
    expect(missingYear.status).toBe(400);
    expect(missingYear.body.error.details).toEqual([
      { field: "year", message: "Enter your year (for example, 2)" },
    ]);

    await clearTestDb();
    const institute = await atDetailsStep("institute");
    const ok = await step(institute, details({ year: undefined }));
    expect(ok.status).toBe(200);
  });

  it.each([
    ["an impossible date", { dateOfBirth: "2004-02-31" }, "dateOfBirth"],
    ["a wrong date format", { dateOfBirth: "14/03/2004" }, "dateOfBirth"],
    ["a future date", { dateOfBirth: "2999-01-01" }, "dateOfBirth"],
    ["an age over 100", { dateOfBirth: "1900-01-01" }, "dateOfBirth"],
    ["no purposes", { purposes: [] }, "purposes"],
    ["an unknown purpose", { purposes: ["hacking"] }, "purposes.0"],
    ["a duplicate purpose", { purposes: ["skills", "skills"] }, "purposes"],
    ["a too short institution", { institutionName: "A" }, "institutionName"],
  ])("rejects %s", async (_label, override, field) => {
    const token = await atDetailsStep();

    const res = await step(token, details(override));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(
      res.body.error.details.map((d: { field: string }) => d.field),
    ).toContain(field);
  });

  it("rejects unknown fields", async () => {
    const token = await atDetailsStep();

    const res = await step(token, details({ plan: "pro" }));

    expect(res.status).toBe(400);
  });
});

describe("age gate", () => {
  async function atDetailsStep() {
    const { token, cookie } = await newUser();
    await step(token, { step: "role", role: "college" });
    return { token, cookie };
  }

  it("accepts someone who turns 18 today", async () => {
    const { token } = await atDetailsStep();

    const res = await step(token, details({ dateOfBirth: yearsAgo(18) }));

    expect(res.status).toBe(200);
  });

  it("deletes the account and its tokens for someone one day short of 18", async () => {
    const { token, cookie } = await atDetailsStep();

    const res = await step(token, details({ dateOfBirth: yearsAgo(18, 1) }));

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("UNDERAGE");
    expect((res.headers["set-cookie"] as unknown as string[])[0]).toContain(
      "fn_refresh=;",
    );
    expect(await User.countDocuments()).toBe(0);
    expect(await RefreshToken.countDocuments()).toBe(0);

    const refresh = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", cookie);
    expect(refresh.status).toBe(401);
    const me = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`);
    expect(me.status).toBe(401);
  });
});

describe("terms validation", () => {
  async function atTermsStep() {
    const { token } = await newUser();
    await step(token, { step: "role", role: "college" });
    await step(token, details());
    return token;
  }

  it("rejects acceptTerms false and an old terms version", async () => {
    const token = await atTermsStep();

    const declined = await step(token, terms({ acceptTerms: false }));
    expect(declined.status).toBe(400);
    expect(declined.body.error.details[0].field).toBe("acceptTerms");

    const oldVersion = await step(token, terms({ termsVersion: "2020-01" }));
    expect(oldVersion.status).toBe(400);
    expect(oldVersion.body.error.details[0].field).toBe("termsVersion");
  });
});

describe("requireOnboarded middleware", () => {
  const gated = express();
  gated.get("/gated", requireAuth, requireOnboarded, (_req, res) => {
    res.json({ success: true });
  });
  gated.use(errorHandler);

  it("blocks until onboarding is done, then lets the user through", async () => {
    const { token } = await newUser();
    const auth = { Authorization: `Bearer ${token}` };

    const blocked = await request(gated).get("/gated").set(auth);
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe("ONBOARDING_REQUIRED");

    await step(token, { step: "role", role: "college" });
    await step(token, details());
    await step(token, terms());

    expect((await request(gated).get("/gated").set(auth)).status).toBe(200);
  });
});
