import { AxiosError } from "axios";
import { describe, expect, it } from "vitest";
import { apiError } from "../test/fixtures";
import { parseApiError } from "./errors";

describe("parseApiError", () => {
  it("maps a server error code to a friendly message and field errors", () => {
    const error = parseApiError(
      apiError("VALIDATION_ERROR", 400, [
        { field: "confirmPassword", message: "Passwords match nahi karte" },
        { field: "confirmPassword", message: "second message ignored" },
      ]),
    );

    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.message).toBe("Kuch fields sahi nahi hain.");
    expect(error.fields).toEqual({ confirmPassword: "Passwords match nahi karte" });
  });

  it("falls back to INTERNAL_ERROR for unknown server codes", () => {
    expect(parseApiError(apiError("SOMETHING_NEW", 500)).message).toBe(
      "Kuch gadbad hui. Dobara try karo.",
    );
  });

  it("reports a network error when there is no response", () => {
    expect(parseApiError(new AxiosError("Network Error")).code).toBe("NETWORK_ERROR");
  });

  it("handles non-axios errors", () => {
    expect(parseApiError(new Error("boom")).code).toBe("INTERNAL_ERROR");
  });
});
