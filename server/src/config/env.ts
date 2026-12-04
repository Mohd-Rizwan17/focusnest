import "dotenv/config";
import { z } from "zod";

const duration = z.string().regex(/^\d+[smhd]$/, "use a value like 15m, 7d");
const emptyToUndefined = (value: string | undefined) => value || undefined;

// Naye variables us phase mein jodna jab unka use shuru ho (.env.example mein pehle se hain)
const schema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().positive().default(5000),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    MONGODB_URI: z.string().min(1),
    CLIENT_URL: z.string().min(1),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    ACCESS_TOKEN_TTL: duration.default("15m"),
    REFRESH_TOKEN_TTL: duration.default("7d"),
    COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
    COOKIE_SECURE: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    COOKIE_DOMAIN: z.string().optional().transform(emptyToUndefined),
    TURNSTILE_SECRET_KEY: z.string().optional().transform(emptyToUndefined),
  })
  .superRefine((value, ctx) => {
    const fail = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });

    if (value.JWT_ACCESS_SECRET === value.JWT_REFRESH_SECRET) {
      fail("JWT_REFRESH_SECRET", "must be different from JWT_ACCESS_SECRET");
    }
    if (value.COOKIE_SAMESITE === "none" && !value.COOKIE_SECURE) {
      fail("COOKIE_SECURE", "must be true when COOKIE_SAMESITE is none");
    }
    if (value.NODE_ENV === "production") {
      if (!value.COOKIE_SECURE)
        fail("COOKIE_SECURE", "must be true in production");
      if (!value.TURNSTILE_SECRET_KEY)
        fail("TURNSTILE_SECRET_KEY", "required in production");
    }
  });

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const names = [
    ...new Set(parsed.error.issues.map((issue) => issue.path.join("."))),
  ].join(", ");
  console.error(`Invalid or missing environment variables: ${names}`);
  process.exit(1);
}

export const env = parsed.data;
