import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../features/auth/authApi";
import { setAccessToken } from "../lib/tokenStore";
import { apiError, makeUser } from "../test/fixtures";
import { renderWithProviders, signedOut } from "../test/utils";
import Signup from "./Signup";

vi.mock("../features/auth/authApi");

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const fillValidForm = () => {
  fill("Full name", "Mohd Rizwan");
  fill("Username", "Rizwan_Dev");
  fill("Email", "Rizwan@College.edu");
  fill("Password", "password123");
  fill("Confirm password", "password123");
  fill("Security question", "first-school");
  fill("Security answer", "City School");
};

const submit = () => fireEvent.click(screen.getByRole("button", { name: "Next" }));

beforeEach(() => {
  vi.resetAllMocks();
  setAccessToken(null);
});

describe("Signup page", () => {
  it("shows every field error for an empty form and does not call the API", () => {
    renderWithProviders(<Signup />, { preloaded: signedOut });

    submit();

    expect(screen.getByText("Naam 2 se 50 characters ka ho")).toBeInTheDocument();
    expect(screen.getByText("Valid email daalo")).toBeInTheDocument();
    expect(screen.getByText("Security question chuno")).toBeInTheDocument();
    expect(authApi.signup).not.toHaveBeenCalled();
  });

  it("shows a mismatch error on confirm password", () => {
    renderWithProviders(<Signup />, { preloaded: signedOut });

    fillValidForm();
    fill("Confirm password", "different123");
    submit();

    expect(screen.getByText("Passwords match nahi karte")).toBeInTheDocument();
    expect(authApi.signup).not.toHaveBeenCalled();
  });

  it("checks username availability on blur and reuses the answer", async () => {
    vi.mocked(authApi.isUsernameAvailable).mockResolvedValue(false);
    renderWithProviders(<Signup />, { preloaded: signedOut });

    fill("Username", "rizwan_dev");
    fireEvent.blur(screen.getByLabelText("Username"));
    expect(await screen.findByText("Ye username le liya gaya hai.")).toBeInTheDocument();

    fill("Username", "someone_new");
    vi.mocked(authApi.isUsernameAvailable).mockResolvedValue(true);
    fireEvent.blur(screen.getByLabelText("Username"));
    expect(await screen.findByText("Username available hai")).toBeInTheDocument();

    fill("Username", "rizwan_dev");
    fireEvent.blur(screen.getByLabelText("Username"));
    expect(await screen.findByText("Ye username le liya gaya hai.")).toBeInTheDocument();
    expect(authApi.isUsernameAvailable).toHaveBeenCalledTimes(2);
  });

  it("does not call the availability endpoint for an invalid username", () => {
    renderWithProviders(<Signup />, { preloaded: signedOut });

    fill("Username", "a");
    fireEvent.blur(screen.getByLabelText("Username"));

    expect(authApi.isUsernameAvailable).not.toHaveBeenCalled();
    expect(screen.getByText("Username 3 se 20 characters ka ho (a-z, 0-9, _)")).toBeInTheDocument();
  });

  it("submits the normalized payload and signs the user in", async () => {
    vi.mocked(authApi.signup).mockResolvedValue({ user: makeUser(), accessToken: "token-1" });
    const { store } = renderWithProviders(<Signup />, { preloaded: signedOut });

    fillValidForm();
    submit();

    await waitFor(() => expect(store.getState().auth.status).toBe("authenticated"));
    expect(authApi.signup).toHaveBeenCalledWith({
      name: "Mohd Rizwan",
      username: "rizwan_dev",
      email: "rizwan@college.edu",
      password: "password123",
      confirmPassword: "password123",
      securityQuestionId: "first-school",
      securityAnswer: "City School",
      humanToken: "dev-skip",
    });
  });

  it("shows EMAIL_TAKEN under the email field", async () => {
    vi.mocked(authApi.signup).mockRejectedValue(apiError("EMAIL_TAKEN", 409));
    renderWithProviders(<Signup />, { preloaded: signedOut });

    fillValidForm();
    submit();

    expect(await screen.findByText("Is email se account pehle se hai.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("shows server field errors from VALIDATION_ERROR", async () => {
    vi.mocked(authApi.signup).mockRejectedValue(
      apiError("VALIDATION_ERROR", 400, [
        { field: "securityAnswer", message: "Jawab bahut chhota hai" },
      ]),
    );
    renderWithProviders(<Signup />, { preloaded: signedOut });

    fillValidForm();
    submit();

    expect(await screen.findByText("Jawab bahut chhota hai")).toBeInTheDocument();
  });

  it("shows a banner for a failed human check", async () => {
    vi.mocked(authApi.signup).mockRejectedValue(apiError("HUMAN_CHECK_FAILED", 400));
    renderWithProviders(<Signup />, { preloaded: signedOut });

    fillValidForm();
    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Human check dobara karo.");
  });
});
