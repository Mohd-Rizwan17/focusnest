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
  fill("Password", "newPass1234");
  fill("Confirm password", "newPass1234");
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

    expect(screen.getByText("Name must be between 2 and 50 characters")).toBeInTheDocument();
    expect(screen.getByText("Please enter a valid email")).toBeInTheDocument();
    expect(screen.getByText("Please select a security question")).toBeInTheDocument();
    expect(authApi.signup).not.toHaveBeenCalled();
  });

  it("shows a mismatch error on confirm password", () => {
    renderWithProviders(<Signup />, { preloaded: signedOut });

    fillValidForm();
    fill("Confirm password", "different123");
    submit();

    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    expect(authApi.signup).not.toHaveBeenCalled();
  });

  it("checks username availability on blur and reuses the answer", async () => {
    vi.mocked(authApi.isUsernameAvailable).mockResolvedValue(false);
    renderWithProviders(<Signup />, { preloaded: signedOut });

    fill("Username", "rizwan_dev");
    fireEvent.blur(screen.getByLabelText("Username"));
    expect(await screen.findByText("This username is already taken.")).toBeInTheDocument();

    fill("Username", "someone_new");
    vi.mocked(authApi.isUsernameAvailable).mockResolvedValue(true);
    fireEvent.blur(screen.getByLabelText("Username"));
    expect(
      await screen.findByText("This username is available."),
    ).toBeInTheDocument();

    fill("Username", "rizwan_dev");
    fireEvent.blur(screen.getByLabelText("Username"));
    expect(await screen.findByText("This username is already taken.")).toBeInTheDocument();
    expect(authApi.isUsernameAvailable).toHaveBeenCalledTimes(2);
  });

  it("does not call the availability endpoint for an invalid username", () => {
    renderWithProviders(<Signup />, { preloaded: signedOut });

    fill("Username", "a");
    fireEvent.blur(screen.getByLabelText("Username"));

    expect(authApi.isUsernameAvailable).not.toHaveBeenCalled();
    expect(screen.getByText("Username must be between 3 and 20 characters (a-z, 0-9, _)")).toBeInTheDocument();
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
      password: "newPass1234",
      confirmPassword: "newPass1234",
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

    expect(await screen.findByText("An account with this email already exists.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("shows server field errors from VALIDATION_ERROR", async () => {
    vi.mocked(authApi.signup).mockRejectedValue(
      apiError("VALIDATION_ERROR", 400, [
        { field: "securityAnswer", message: "Answer is too short" },
      ]),
    );
    renderWithProviders(<Signup />, { preloaded: signedOut });

    fillValidForm();
    submit();

    expect(await screen.findByText("Answer is too short")).toBeInTheDocument();
  });

  it("shows a banner for a failed human check", async () => {
    vi.mocked(authApi.signup).mockRejectedValue(apiError("HUMAN_CHECK_FAILED", 400));
    renderWithProviders(<Signup />, { preloaded: signedOut });

    fillValidForm();
    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Please complete the human verification");
  });
});
