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
    question: "Mera pehla school kaunsa tha?",
  });
  fill("Email or username", " Rizwan_Dev ");
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByText("Mera pehla school kaunsa tha?");
};

const fillReset = (overrides: Partial<Record<string, string>> = {}) => {
  fill("Aapka jawab", overrides.answer ?? " City School ");
  fill("New password", overrides.newPassword ?? "newPass1234");
  fill("Confirm new password", overrides.confirmPassword ?? "newPass1234");
  fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
};

beforeEach(() => vi.resetAllMocks());

describe("ForgotPassword page", () => {
  it("asks for the identifier first and validates it", () => {
    renderWithProviders(<ForgotPassword />, { preloaded: signedOut });

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByText("Email ya username daalo")).toBeInTheDocument();
    expect(authApi.getRecoveryQuestion).not.toHaveBeenCalled();
  });

  it("shows the question, resets the password and shows success", async () => {
    vi.mocked(authApi.resetPassword).mockResolvedValue();
    renderWithProviders(<ForgotPassword />, { preloaded: signedOut });

    await toAnswerStep();
    expect(authApi.getRecoveryQuestion).toHaveBeenCalledWith("rizwan_dev");

    fillReset();

    expect(await screen.findByText("Password badal gaya")).toBeInTheDocument();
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

    expect(screen.getByText("Password kam se kam 8 characters ka ho")).toBeInTheDocument();
    expect(screen.getByText("Passwords match nahi karte")).toBeInTheDocument();
    expect(authApi.resetPassword).not.toHaveBeenCalled();
  });

  it("shows RECOVERY_FAILED and stays on the answer step", async () => {
    vi.mocked(authApi.resetPassword).mockRejectedValue(apiError("RECOVERY_FAILED", 401));
    renderWithProviders(<ForgotPassword />, { preloaded: signedOut });
    await toAnswerStep();

    fillReset();

    expect(await screen.findByRole("alert")).toHaveTextContent("Jawab ya account sahi nahi.");
    expect(screen.getByRole("button", { name: "Reset password" })).toBeEnabled();
  });

  it("lets the user go back and try another account", async () => {
    renderWithProviders(<ForgotPassword />, { preloaded: signedOut });
    await toAnswerStep();

    fireEvent.click(screen.getByRole("button", { name: "Doosra account try karo" }));

    expect(screen.getByLabelText("Email or username")).toBeInTheDocument();
  });
});
