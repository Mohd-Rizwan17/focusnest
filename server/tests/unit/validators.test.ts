import { describe, expect, it } from "vitest";
import {
  loginSchema,
  signupSchema,
  usernameQuerySchema,
} from "../../src/validators/auth";
import { signupBody } from "../helpers/auth";

const fieldsOf = (result: ReturnType<typeof signupSchema.safeParse>) =>
  result.success
    ? []
    : result.error.issues.map((issue) => issue.path.join("."));

describe("signupSchema", () => {
  it("accepts a valid body and normalizes email and username", () => {
    const result = signupSchema.parse(
      signupBody({ email: " Rizwan@College.EDU ", username: "Rizwan_Dev" }),
    );

    expect(result.email).toBe("rizwan@college.edu");
    expect(result.username).toBe("rizwan_dev");
  });

  it("rejects mismatching passwords on confirmPassword", () => {
    expect(
      fieldsOf(
        signupSchema.safeParse(signupBody({ confirmPassword: "different1" })),
      ),
    ).toEqual(["confirmPassword"]);
  });

  it("rejects short passwords and passwords over 72 bytes", () => {
    expect(
      fieldsOf(
        signupSchema.safeParse(
          signupBody({ password: "short", confirmPassword: "short" }),
        ),
      ),
    ).toContain("password");
    const long = "a".repeat(73);
    expect(
      fieldsOf(
        signupSchema.safeParse(
          signupBody({ password: long, confirmPassword: long }),
        ),
      ),
    ).toContain("password");
  });

  it("counts bytes, not characters, for the 72 limit", () => {
    const emoji = "😀".repeat(19);
    expect(
      fieldsOf(
        signupSchema.safeParse(
          signupBody({ password: emoji, confirmPassword: emoji }),
        ),
      ),
    ).toContain("password");
  });

  it.each(["ab", "has space", "UPPER-dash", "a".repeat(21), "name@x"])(
    "rejects username %s",
    (username) => {
      expect(
        fieldsOf(signupSchema.safeParse(signupBody({ username }))),
      ).toContain("username");
    },
  );

  it("rejects unknown security questions and unknown fields", () => {
    expect(
      fieldsOf(
        signupSchema.safeParse(signupBody({ securityQuestionId: "nope" })),
      ),
    ).toContain("securityQuestionId");
    expect(signupSchema.safeParse(signupBody({ plan: "pro" })).success).toBe(
      false,
    );
  });

  it("rejects an object where a string is expected (NoSQL injection shape)", () => {
    expect(
      signupSchema.safeParse(signupBody({ email: { $gt: "" } })).success,
    ).toBe(false);
    expect(
      loginSchema.safeParse({ identifier: { $gt: "" }, password: "x" }).success,
    ).toBe(false);
  });
});

describe("usernameQuerySchema", () => {
  it("normalizes and validates the username query", () => {
    expect(usernameQuerySchema.parse({ u: "Rizwan_Dev" }).u).toBe("rizwan_dev");
    expect(usernameQuerySchema.safeParse({ u: "x" }).success).toBe(false);
  });
});
