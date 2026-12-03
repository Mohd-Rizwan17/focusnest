import { describe, expect, it } from "vitest";
import { parseDurationSeconds } from "../../src/utils/duration";

describe("parseDurationSeconds", () => {
  it("converts s, m, h and d", () => {
    expect(parseDurationSeconds("30s")).toBe(30);
    expect(parseDurationSeconds("15m")).toBe(900);
    expect(parseDurationSeconds("2h")).toBe(7200);
    expect(parseDurationSeconds("7d")).toBe(604800);
  });

  it("rejects invalid values", () => {
    expect(() => parseDurationSeconds("15")).toThrow();
    expect(() => parseDurationSeconds("m15")).toThrow();
    expect(() => parseDurationSeconds("1w")).toThrow();
  });
});
