import type { Response } from "supertest";

export const signupBody = (overrides: Record<string, unknown> = {}) => ({
  name: "Mohd Rizwan",
  username: "rizwan_dev",
  email: "rizwan@college.edu",
  password: "password123",
  confirmPassword: "password123",
  securityQuestionId: "first-school",
  securityAnswer: "City Public School",
  humanToken: "test-token",
  ...overrides,
});

// "fn_refresh=...; Path=...; HttpOnly" se sirf "fn_refresh=..." nikalta hai
export function refreshCookieOf(res: Response): string {
  const cookies = res.headers["set-cookie"] as unknown as string[] | undefined;
  const cookie = cookies?.find((value) => value.startsWith("fn_refresh="));
  if (!cookie) throw new Error("fn_refresh cookie not set");
  return cookie.split(";")[0]!;
}
