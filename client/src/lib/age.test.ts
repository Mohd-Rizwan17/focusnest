import { describe, expect, it } from "vitest";
import { calculateAge } from "./age";

const at = (iso: string) => new Date(`${iso}T12:00:00.000Z`);

describe("calculateAge", () => {
  it("counts a full year only on the birthday", () => {
    expect(calculateAge("2008-03-14", at("2026-03-13"))).toBe(17);
    expect(calculateAge("2008-03-14", at("2026-03-14"))).toBe(18);
    expect(calculateAge("2008-03-14", at("2026-03-15"))).toBe(18);
  });

  it("handles earlier months and leap day birthdays", () => {
    expect(calculateAge("2000-12-31", at("2026-01-01"))).toBe(25);
    expect(calculateAge("2004-02-29", at("2026-02-28"))).toBe(21);
    expect(calculateAge("2004-02-29", at("2026-03-01"))).toBe(22);
  });
});
