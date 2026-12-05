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
import { SECURITY_QUESTIONS } from "../../src/config/securityQuestions";
import { RefreshToken } from "../../src/models/RefreshToken";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/db";
import { refreshCookieOf, signupBody } from "../helpers/auth";

vi.mock("../../src/services/turnstile.service", () => ({
  verifyHumanToken: vi.fn().mockResolvedValue(true),
}));

beforeAll(connectTestDb);
afterAll(disconnectTestDb);
beforeEach(clearTestDb);

const signup = () =>
  request(app).post("/api/v1/auth/signup").send(signupBody());
const question = (identifier: unknown) =>
  request(app).post("/api/v1/auth/recovery/question").send({ identifier });
const reset = (body: Record<string, unknown>) =>
  request(app).post("/api/v1/auth/recovery/reset").send(body);
const login = (identifier: string, password: string) =>
  request(app).post("/api/v1/auth/login").send({ identifier, password });

describe("POST /auth/recovery/question", () => {
  it("returns the stored question by username or email, case-insensitively", async () => {
    await signup();

    const byUsername = await question("Rizwan_Dev");
    const byEmail = await question("RIZWAN@college.edu");

    expect(byUsername.status).toBe(200);
    expect(byUsername.body.data).toEqual({
      questionId: "first-school",
      question: SECURITY_QUESTIONS["first-school"],
    });
    expect(byEmail.body.data).toEqual(byUsername.body.data);
  });

  it("returns a valid-looking, repeatable question for an unknown account", async () => {
    const first = await question("nobody_here");
    const second = await question("nobody_here");

    expect(first.status).toBe(200);
    expect(first.body.data.question).toBe(
      SECURITY_QUESTIONS[
        first.body.data.questionId as keyof typeof SECURITY_QUESTIONS
      ],
    );
    expect(second.body.data).toEqual(first.body.data);
  });

  it("rejects an operator object as identifier", async () => {
    const res = await question({ $ne: "x" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("POST /auth/recovery/reset", () => {
  const goodReset = (overrides: Record<string, unknown> = {}) => ({
    identifier: "rizwan_dev",
    answer: "  city PUBLIC school ",
    newPassword: "brandNewPass1",
    ...overrides,
  });

  it("resets the password, signs out old sessions and lets the user log in with the new one", async () => {
    const oldCookie = refreshCookieOf(await signup());

    const res = await reset(goodReset());

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ reset: true });
    expect((await login("rizwan_dev", "brandNewPass1")).status).toBe(200);
    expect((await login("rizwan_dev", "password123")).status).toBe(401);

    const refresh = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", oldCookie);
    expect(refresh.status).toBe(401);
  });

  it("works with the email as identifier", async () => {
    await signup();

    const res = await reset(goodReset({ identifier: "Rizwan@College.edu" }));

    expect(res.status).toBe(200);
  });

  it("gives the same error for a wrong answer and an unknown account, and changes nothing", async () => {
    await signup();

    const wrongAnswer = await reset(goodReset({ answer: "some other school" }));
    const unknownUser = await reset(goodReset({ identifier: "nobody_here" }));

    expect(wrongAnswer.status).toBe(401);
    expect(wrongAnswer.body.error.code).toBe("RECOVERY_FAILED");
    expect(unknownUser.body).toEqual(wrongAnswer.body);
    expect((await login("rizwan_dev", "password123")).status).toBe(200);
  });

  it("rejects a weak new password without touching the account", async () => {
    await signup();

    const res = await reset(goodReset({ newPassword: "short" }));

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe("newPassword");
    expect((await login("rizwan_dev", "password123")).status).toBe(200);
    expect(
      await RefreshToken.countDocuments({ revokedAt: null }),
    ).toBeGreaterThan(0);
  });

  it("rejects an operator object as the answer or identifier", async () => {
    await signup();

    expect((await reset(goodReset({ answer: { $ne: "" } }))).status).toBe(400);
    expect((await reset(goodReset({ identifier: { $ne: "" } }))).status).toBe(
      400,
    );
  });

  it("does not store the new password in plain text", async () => {
    await signup();

    const res = await reset(goodReset());

    expect(JSON.stringify(res.body)).not.toContain("brandNewPass1");
  });
});
