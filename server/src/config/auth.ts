import { env } from "./env";
import { parseDurationSeconds } from "../utils/duration";

export const ACCESS_TTL_SECONDS = parseDurationSeconds(env.ACCESS_TOKEN_TTL);
export const REFRESH_TTL_SECONDS = parseDurationSeconds(env.REFRESH_TOKEN_TTL);

export const BCRYPT_COST = env.NODE_ENV === "test" ? 4 : 12;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;

export const REFRESH_COOKIE_NAME = "fn_refresh";
export const REFRESH_COOKIE_PATH = "/api/v1/auth";
