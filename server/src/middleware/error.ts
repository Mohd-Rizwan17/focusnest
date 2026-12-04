import type { ErrorRequestHandler, Response } from "express";
import { ZodError } from "zod";
import { ApiError, type ErrorCode, type ErrorDetail } from "../utils/ApiError";
import { logger } from "../utils/logger";

const send = (
  res: Response,
  status: number,
  code: ErrorCode,
  message: string,
  details: ErrorDetail[] = [],
) =>
  res
    .status(status)
    .json({ success: false, error: { code, message, details } });

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    send(res, err.status, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    send(res, 400, "VALIDATION_ERROR", "Invalid request data", details);
    return;
  }

  if (err?.type === "entity.parse.failed" || err?.type === "entity.too.large") {
    send(res, 400, "VALIDATION_ERROR", "Invalid request body");
    return;
  }

  if (err?.code === 11000) {
    send(res, 409, "CONFLICT", "Duplicate value");
    return;
  }

  logger.error({ err }, "Unhandled error");
  send(res, 500, "INTERNAL_ERROR", "Something went wrong");
};
