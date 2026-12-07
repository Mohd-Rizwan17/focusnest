import { describe, expect, it } from "vitest";
import { validateLogin, validateReset, validateSignup, type SignupValues } from "./validation";

const validSignup: SignupValues = {
  name: "Mohd Rizwan",
  username: "rizwan_dev",
  email: "rizwan@college.edu",
  password: "password123",
  confirmPassword: "password123",
  securityQuestionId: "first-school",
  securityAnswer: "City School",
};

describe("validateSignup", () => {
  it("accepts a valid form", () => {
    expect(validateSignup(validSignup)).toEqual({});
  });

  it("flags mismatching passwords on confirmPassword", () => {
    expect(validateSignup({ ...validSignup, confirmPassword: "different1" })).toEqual({
      confirmPassword: "Passwords match nahi karte",
    });
  });

  it("rejects short passwords and passwords over 72 bytes", () => {
    expect(
      validateSignup({ ...validSignup, password: "short", confirmPassword: "short" }).password,
    ).toBeDefined();
    const long = "a".repeat(73);
    expect(
      validateSignup({ ...validSignup, password: long, confirmPassword: long }).password,
    ).toBeDefined();
  });

  it("counts bytes, not characters, for the 72 limit", () => {
    const emoji = "😀".repeat(19);
    expect(
      validateSignup({ ...validSignup, password: emoji, confirmPassword: emoji }).password,
    ).toBeDefined();
  });

  it.each(["ab", "has space", "UPPER-dash", "a".repeat(21), "name@x"])(
    "rejects username %s",
    (username) => {
      expect(validateSignup({ ...validSignup, username }).username).toBeDefined();
    },
  );

  it("accepts an uppercase username because it is normalized", () => {
    expect(validateSignup({ ...validSignup, username: "Rizwan_Dev" }).username).toBeUndefined();
  });

  it("rejects a bad email, unknown question and empty answer", () => {
    const errors = validateSignup({
      ...validSignup,
      email: "not-an-email",
      securityQuestionId: "nope",
      securityAnswer: " ",
    });
    expect(Object.keys(errors).sort()).toEqual(["email", "securityAnswer", "securityQuestionId"]);
  });
});

describe("validateLogin", () => {
  it("requires both fields", () => {
    expect(Object.keys(validateLogin({ identifier: " ", password: "" })).sort()).toEqual([
      "identifier",
      "password",
    ]);
    expect(validateLogin({ identifier: "rizwan_dev", password: "x" })).toEqual({});
  });
});

describe("validateReset", () => {
  it("checks the answer, new password and confirmation", () => {
    expect(
      validateReset({ answer: "city", newPassword: "newPass1234", confirmPassword: "newPass1234" }),
    ).toEqual({});
    expect(
      Object.keys(
        validateReset({ answer: "", newPassword: "short", confirmPassword: "other" }),
      ).sort(),
    ).toEqual(["answer", "confirmPassword", "newPassword"]);
  });
});
