import { describe, expect, it } from "vitest";
import { splitByHour } from "../../src/utils/time";

describe("splitByHour", () => {
  it("cuts a span at local midnight", () => {
    const from = Date.parse("2027-01-01T23:50:00+05:30");
    const to = Date.parse("2027-01-02T00:05:00+05:30");

    expect(splitByHour(from, to, "Asia/Kolkata")).toEqual([
      { day: "2027-01-01", hour: 23, ms: 600_000 },
      { day: "2027-01-02", hour: 0, ms: 300_000 },
    ]);
  });
});
