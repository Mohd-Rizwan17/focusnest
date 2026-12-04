import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";
import { env } from "../../src/config/env";
import { ApiError } from "../../src/utils/ApiError";
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "../../src/utils/tokens";

const codeOf = (fn: () => unknown) => {
  try {
    fn();
  } catch (err) {
    return err instanceof ApiError ? err.code : "OTHER";
  }
  return "NO_ERROR";
};

describe("tokens", () => {
  it("round-trips an access token", () => {
    expect(verifyAccessToken(signAccessToken("user-1"))).toBe("user-1");
  });

  it("reports an expired access token as TOKEN_EXPIRED", () => {
    const expired = jwt.sign({}, env.JWT_ACCESS_SECRET, {
      subject: "user-1",
      expiresIn: -10,
    });

    expect(codeOf(() => verifyAccessToken(expired))).toBe("TOKEN_EXPIRED");
  });

  it("rejects an access token signed with the refresh secret", () => {
    const wrong = jwt.sign({}, env.JWT_REFRESH_SECRET, {
      subject: "user-1",
      expiresIn: 60,
    });

    expect(codeOf(() => verifyAccessToken(wrong))).toBe("UNAUTHORIZED");
  });

  it("rejects an unsigned (alg none) token", () => {
    const none = `${Buffer.from('{"alg":"none"}').toString("base64url")}.${Buffer.from('{"sub":"user-1"}').toString("base64url")}.`;

    expect(codeOf(() => verifyAccessToken(none))).toBe("UNAUTHORIZED");
  });

  it("round-trips a refresh token with its family", () => {
    expect(verifyRefreshToken(signRefreshToken("user-1", "fam-1"))).toEqual({
      userId: "user-1",
      family: "fam-1",
    });
  });

  it("issues a different refresh token every time", () => {
    expect(signRefreshToken("user-1", "fam-1")).not.toBe(
      signRefreshToken("user-1", "fam-1"),
    );
  });

  it("rejects garbage as REFRESH_INVALID", () => {
    expect(codeOf(() => verifyRefreshToken("garbage"))).toBe("REFRESH_INVALID");
    expect(codeOf(() => verifyRefreshToken(signAccessToken("user-1")))).toBe(
      "REFRESH_INVALID",
    );
  });

  it("hashes tokens deterministically", () => {
    expect(hashToken("abc")).toBe(hashToken("abc"));
    expect(hashToken("abc")).not.toBe(hashToken("abd"));
  });
});
