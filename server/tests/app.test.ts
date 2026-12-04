import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app";

describe("app basics", () => {
  it("returns ok from the health endpoint", async () => {
    const res = await request(app).get("/api/v1/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
  });

  it("returns NOT_FOUND in the standard error shape for unknown routes", async () => {
    const res = await request(app).get("/api/v1/nope");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: { code: "NOT_FOUND", message: "Route not found", details: [] },
    });
  });

  it("returns VALIDATION_ERROR for a broken JSON body", async () => {
    const res = await request(app)
      .post("/api/v1/health")
      .set("Content-Type", "application/json")
      .send("{ not json");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("blocks origins that are not in the allowlist", async () => {
    const res = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://evil.example");

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("allows the configured client origin with credentials", async () => {
    const res = await request(app)
      .get("/api/v1/health")
      .set("Origin", "http://localhost:5173");

    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173",
    );
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
  });

  it("does not expose the x-powered-by header", async () => {
    const res = await request(app).get("/api/v1/health");

    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});
