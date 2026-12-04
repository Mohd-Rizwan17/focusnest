import { describe, expect, it } from "vitest";
import {
  hashPassword,
  normalizeSecurityAnswer,
  verifyPassword,
} from "../../src/utils/password";

describe("password utils", () => {
  it("hashes without storing the plain text and verifies it", async () => {
    const hash = await hashPassword("password123");

    expect(hash).not.toContain("password123");
    expect(await verifyPassword("password123", hash)).toBe(true);
    expect(await verifyPassword("password124", hash)).toBe(false);
  });

  it("normalizes security answers", () => {
    expect(normalizeSecurityAnswer("  City Public SCHOOL ")).toBe(
      "city public school",
    );
  });
});
