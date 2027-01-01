import type { CorsOptions } from "cors";
import { env } from "./env";
import { ApiError } from "../utils/ApiError";

export const allowedOrigins = env.CLIENT_URL.split(",").map((origin) => origin.trim());

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new ApiError(403, "FORBIDDEN", "Origin not allowed"));
  },
  credentials: true,
};
