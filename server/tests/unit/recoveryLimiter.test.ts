import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { errorHandler } from "../../src/middleware/error";
import { createRateLimiter, recoveryKey } from "../../src/middleware/rateLimit";

const buildApp = () => {
  const app = express();
  app.use(express.json());
  app.post(
    "/reset",
    createRateLimiter({
      windowMs: 60_000,
      max: 2,
      skipSuccessfulRequests: true,
      keyGenerator: recoveryKey,
    }),
    (req, res) => {
      res.status(req.body.ok ? 200 : 401).json({});
    },
  );
  app.use(errorHandler);
  return app;
};

describe("recovery limiter", () => {
  it("blocks repeated failures for one identifier but not for another", async () => {
    const app = buildApp();
    const fail = (identifier: string) =>
      request(app).post("/reset").send({ identifier, ok: false });

    expect((await fail("a")).status).toBe(401);
    expect((await fail("a")).status).toBe(401);
    const blocked = await fail("a");
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");

    expect((await fail("b")).status).toBe(401);
  });

  it("does not count successful requests", async () => {
    const app = buildApp();

    for (let i = 0; i < 5; i += 1) {
      const res = await request(app)
        .post("/reset")
        .send({ identifier: "c", ok: true });
      expect(res.status).toBe(200);
    }
  });
});
