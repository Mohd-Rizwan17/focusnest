import { env } from "../config/env";
import { logger } from "../utils/logger";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
let warnedAboutMissingKey = false;

export async function verifyHumanToken(
  token: string,
  ip?: string,
): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) {
    if (!warnedAboutMissingKey) {
      logger.warn(
        "TURNSTILE_SECRET_KEY not set, human check skipped (allowed only outside production)",
      );
      warnedAboutMissingKey = true;
    }
    return true;
  }

  const body = new URLSearchParams({
    secret: env.TURNSTILE_SECRET_KEY,
    response: token,
  });
  if (ip) body.set("remoteip", ip);

  try {
    const res = await fetch(VERIFY_URL, { method: "POST", body });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (err) {
    logger.error(
      { reason: err instanceof Error ? err.message : String(err) },
      "Turnstile verify failed",
    );
    return false;
  }
}
