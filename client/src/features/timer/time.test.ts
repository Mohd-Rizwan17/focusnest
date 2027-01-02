import { describe, expect, it } from "vitest";
import { formatTime, getRemainingMs } from "./time";
import type { Timer } from "./types";

const running: Timer = {
  status: "running",
  phase: "focus",
  startedAt: 1000,
  durationMs: 35 * 60_000,
  remainingMs: null,
  phaseTotalMs: 35 * 60_000,
  cycle: 0,
};

describe("getRemainingMs", () => {
  it("counts down while running", () => {
    const now = 1000 + 5 * 60_000;

    expect(formatTime(getRemainingMs(running, now, 35))).toBe("30:00");
  });

  it("keeps the time left while paused", () => {
    const paused: Timer = {
      ...running,
      status: "paused",
      startedAt: null,
      durationMs: null,
      remainingMs: 30 * 60_000,
    };

    expect(formatTime(getRemainingMs(paused, 999_999_999, 35))).toBe("30:00");
  });
});
