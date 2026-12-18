import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../features/auth/authApi";
import { apiError } from "../test/fixtures";
import { renderWithProviders, signedOut } from "../test/utils";
import ForgotPassword from "./ForgotPassword";

vi.mock("../features/auth/authApi");

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const toAnswerStep = async () => {
  vi.mocked(authApi.getRecoveryQuestion).mockResolvedValue({
    questionId: "first-school",
    question: "What was the name of your first school?",
  });
  fill("Email or username", " Rizwan_Dev ");
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByText("What was the name of your first school?");
};

const fillReset = (overrides: Partial<Record<string, string>> = {}) => {
  fill("Your answer", overrides.answer ?? " City School ");
  fill("New password", overrides.newPassword ?? "newPass1234");
  fill("Confirm new password", overrides.confirmPassword ?? "newPass1234");
  fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
};

beforeEach(() => vi.resetAllMocks());

describe("ForgotPassword page", () => {
  it("asks for the identifier first and validates it", () => {
    renderWithProviders(<ForgotPassword />, { preloaded: signedOut });

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(
      screen.getByText("Enter your email or username"),
    ).toBeInTheDocument();
    expect(authApi.getRecoveryQuestion).not.toHaveBeenCalled();
  });

  it("shows the question, resets the password and shows success", async () => {
    vi.mocked(authApi.resetPassword).mockResolvedValue();
    renderWithProviders(<ForgotPassword />, { preloaded: signedOut });

    await toAnswerStep();
    expect(authApi.getRecoveryQuestion).toHaveBeenCalledWith("rizwan_dev");

    fillReset();

    expect(await screen.findByText("Password changed")).toBeInTheDocument();
    expect(authApi.resetPassword).toHaveBeenCalledWith({
      identifier: "rizwan_dev",
      answer: "City School",
      newPassword: "newPass1234",
    });
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
  });

  it("validates the new password before calling the API", async () => {
    renderWithProviders(<ForgotPassword />, { preloaded: signedOut });
    await toAnswerStep();

    fillReset({ newPassword: "short", confirmPassword: "different" });

    expect(screen.getByText("Password must be at least 8 characters long")).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    expect(authApi.resetPassword).not.toHaveBeenCalled();
  });

  it("shows RECOVERY_FAILED and stays on the answer step", async () => {
    vi.mocked(authApi.resetPassword).mockRejectedValue(apiError("RECOVERY_FAILED", 401));
    renderWithProviders(<ForgotPassword />, { preloaded: signedOut });
    await toAnswerStep();

    fillReset();

    expect(await screen.findByRole("alert")).toHaveTextContent("Recovery failed. Please check your answer and try again.");
    expect(screen.getByRole("button", { name: "Reset password" })).toBeEnabled();
  });

  it("lets the user go back and try another account", async () => {
    renderWithProviders(<ForgotPassword />, { preloaded: signedOut });
    await toAnswerStep();

    fireEvent.click(screen.getByRole("button", { name: "try again with a different email or username" }));

    expect(screen.getByLabelText("Email or username")).toBeInTheDocument();
  });
});
