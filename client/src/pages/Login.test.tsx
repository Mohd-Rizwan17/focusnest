import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../features/auth/authApi";
import { getAccessToken, setAccessToken } from "../lib/tokenStore";
import { apiError, makeUser } from "../test/fixtures";
import { renderWithProviders, signedOut } from "../test/utils";
import Login from "./Login";

vi.mock("../features/auth/authApi");

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const submit = () => fireEvent.click(screen.getByRole("button", { name: "Log in" }));

beforeEach(() => {
  vi.resetAllMocks();
  setAccessToken(null);
});

describe("Login page", () => {
  it("shows field errors and does not call the API for an empty form", () => {
    renderWithProviders(<Login />, { preloaded: signedOut });

    submit();

    expect(
      screen.getByText("Please enter your email or username"),
    ).toBeInTheDocument();
    expect(screen.getByText("Please enter your password")).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it("toggles password visibility", () => {
    renderWithProviders(<Login />, { preloaded: signedOut });
    const input = screen.getByLabelText("Password");

    expect(input).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("logs in with trimmed identifier and keeps the token only in memory", async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: makeUser(), accessToken: "token-1" });
    const { store } = renderWithProviders(<Login />, { preloaded: signedOut });

    fill("Email or username", " rizwan_dev ");
    fill("Password", "password123");
    submit();

    await waitFor(() => expect(store.getState().auth.status).toBe("authenticated"));
    expect(authApi.login).toHaveBeenCalledWith({
      identifier: "rizwan_dev",
      password: "password123",
    });
    expect(getAccessToken()).toBe("token-1");
    expect(window.localStorage.length).toBe(0);
  });

  it("shows wrong-credentials error under the password field and re-enables the button", async () => {
    vi.mocked(authApi.login).mockRejectedValue(apiError("INVALID_CREDENTIALS", 401));
    renderWithProviders(<Login />, { preloaded: signedOut });

    fill("Email or username", "rizwan_dev");
    fill("Password", "wrong-password");
    submit();

    expect(
      await screen.findByText("Invalid email or password. Please try again."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("button", { name: "Log in" })).toBeEnabled();
  });

  it("shows a general error for other failures", async () => {
    vi.mocked(authApi.login).mockRejectedValue(apiError("RATE_LIMITED", 429));
    renderWithProviders(<Login />, { preloaded: signedOut });

    fill("Email or username", "rizwan_dev");
    fill("Password", "password123");
    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("You have made too many requests. Please try again later.");
  });

  it("links to signup and password recovery", () => {
    renderWithProviders(<Login />, { preloaded: signedOut });

    expect(screen.getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/signup");
    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
  });
});
