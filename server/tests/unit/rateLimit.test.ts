import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { errorHandler } from "../../src/middleware/error";
import { createRateLimiter } from "../../src/middleware/rateLimit";

describe("createRateLimiter", () => {
  it("returns RATE_LIMITED in the standard error shape after the limit", async () => {
    const app = express();
    app.get(
      "/ping",
      createRateLimiter({ windowMs: 60_000, max: 2 }),
      (_req, res) => {
        res.json({ ok: true });
      },
    );
    app.use(errorHandler);

    expect((await request(app).get("/ping")).status).toBe(200);
    expect((await request(app).get("/ping")).status).toBe(200);

    const blocked = await request(app).get("/ping");
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");
    expect(blocked.headers["retry-after"]).toBeDefined();
  });
});
