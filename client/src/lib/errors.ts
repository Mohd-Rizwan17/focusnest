import axios from "axios";
import type { ApiErrorBody } from "../features/auth/types";
import { ERROR_MESSAGES } from "./constants";

export interface ApiErrorInfo {
  code: string;
  message: string;
  fields: Record<string, string>;
}

export function parseApiError(err: unknown): ApiErrorInfo {
  if (axios.isAxiosError<ApiErrorBody>(err)) {
    const body = err.response?.data?.error;

    if (body?.code) {
      const fields: Record<string, string> = {};
      for (const detail of body.details ?? []) {
        if (!(detail.field in fields)) fields[detail.field] = detail.message;
      }
      return {
        code: body.code,
        message: ERROR_MESSAGES[body.code] ?? ERROR_MESSAGES.INTERNAL_ERROR!,
        fields,
      };
    }

    if (!err.response) {
      return { code: "NETWORK_ERROR", message: ERROR_MESSAGES.NETWORK_ERROR!, fields: {} };
    }
  }

  return { code: "INTERNAL_ERROR", message: ERROR_MESSAGES.INTERNAL_ERROR!, fields: {} };
}
