import { AxiosError } from "axios";
import { describe, expect, it } from "vitest";
import { apiError } from "../test/fixtures";
import { parseApiError } from "./errors";

describe("parseApiError", () => {
  it("maps a server error code to a friendly message and field errors", () => {
    const error = parseApiError(
      apiError("VALIDATION_ERROR", 400, [
        { field: "confirmPassword", message: "Passwords do not match" },
        { field: "confirmPassword", message: "second message ignored" },
      ]),
    );

    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.message).toBe("Please check the form and try again.");
    expect(error.fields).toEqual({ confirmPassword: "Passwords do not match" });
  });

  it("falls back to INTERNAL_ERROR for unknown server codes", () => {
    expect(parseApiError(apiError("SOMETHING_NEW", 500)).message).toBe(
      "Something went wrong. Please try again.",
    );
  });

  it("reports a network error when there is no response", () => {
    expect(parseApiError(new AxiosError("Network Error")).code).toBe("NETWORK_ERROR");
  });

  it("handles non-axios errors", () => {
    expect(parseApiError(new Error("boom")).code).toBe("INTERNAL_ERROR");
  });
});
