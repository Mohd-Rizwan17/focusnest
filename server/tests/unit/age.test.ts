import { describe, expect, it } from "vitest";
import { calculateAge } from "../../src/utils/age";

const at = (iso: string) => new Date(`${iso}T12:00:00.000Z`);
const dob = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe("calculateAge", () => {
  it("counts a full year only on the birthday", () => {
    expect(calculateAge(dob("2008-03-14"), at("2026-03-13"))).toBe(17);
    expect(calculateAge(dob("2008-03-14"), at("2026-03-14"))).toBe(18);
    expect(calculateAge(dob("2008-03-14"), at("2026-03-15"))).toBe(18);
  });

  it("handles earlier months in the same year", () => {
    expect(calculateAge(dob("2000-12-31"), at("2026-01-01"))).toBe(25);
  });

  it("handles a leap day birthday", () => {
    expect(calculateAge(dob("2004-02-29"), at("2026-02-28"))).toBe(21);
    expect(calculateAge(dob("2004-02-29"), at("2026-03-01"))).toBe(22);
  });
});
