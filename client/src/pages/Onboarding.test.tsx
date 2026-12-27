import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RootState } from "../app/store";
import * as authApi from "../features/auth/authApi";
import type { User } from "../features/auth/types";
import { setAccessToken } from "../lib/tokenStore";
import { apiError, makeUser } from "../test/fixtures";
import { renderWithProviders } from "../test/utils";
import Onboarding from "./Onboarding";

vi.mock("../features/auth/authApi");

const authenticated = (user: User): Partial<RootState> => ({
  auth: { status: "authenticated", user },
});

const roleStepUser = makeUser();
const detailsStepUser = makeUser({
  onboarding: { step: "details" },
  profile: { ...makeUser().profile, role: "college" },
});
const termsStepUser = makeUser({
  onboarding: { step: "terms" },
  profile: {
    ...makeUser().profile,
    role: "college",
    institutionName: "ABC College",
    course: "B.Com",
    year: "2",
    purposes: ["placement"],
  },
});

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const fillDetails = (dateOfBirth = "2004-03-14") => {
  fill("College Name", " ABC College ");
  fill("Course", "B.Com");
  fill("Year", "2");
  fill("Date of birth", dateOfBirth);
  fireEvent.click(screen.getByRole("button", { name: "Exam preparation" }));
  fireEvent.click(screen.getByRole("button", { name: "Placement prep" }));
};

const submitDetails = (
  name = "Read Carefully Terms and Conditions Then Submit",
) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.resetAllMocks();
  setAccessToken(null);
});

describe("role step", () => {
  it("shows three cards, keeps School disabled and enables Next after a choice", () => {
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(roleStepUser),
    });

    expect(
      screen.getByRole("radio", { name: /School student/ }),
    ).toBeDisabled();
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    fireEvent.click(screen.getByRole("radio", { name: /College student/ }));

    expect(
      screen.getByRole("radio", { name: /College student/ }),
    ).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("saves the role and moves to the details step", async () => {
    vi.mocked(authApi.submitOnboardingStep).mockResolvedValue(detailsStepUser);
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(roleStepUser),
    });

    fireEvent.click(screen.getByRole("radio", { name: /Institute student/ }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(
      await screen.findByRole("heading", { name: "About You" }),
    ).toBeInTheDocument();
    expect(authApi.submitOnboardingStep).toHaveBeenCalledWith({
      step: "role",
      role: "institute",
    });
  });

  it("shows the server error and stays on the step", async () => {
    vi.mocked(authApi.submitOnboardingStep).mockRejectedValue(
      apiError("SCHOOL_NOT_SUPPORTED_YET", 403),
    );
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(roleStepUser),
    });

    fireEvent.click(screen.getByRole("radio", { name: /College student/ }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Coming Soon: For School Students. FocusNest is currently only available for college and institute students.",
    );
    expect(
      screen.getByRole("heading", { name: "What are you?" }),
    ).toBeInTheDocument();
  });
});

describe("details step", () => {
  it("shows every error for an empty form and does not call the API", () => {
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(detailsStepUser),
    });

    submitDetails();

    expect(
      screen.getByText("College name must be between 2 and 100 characters"),
    ).toBeInTheDocument();
    expect(screen.getByText("Please enter the year")).toBeInTheDocument();
    expect(screen.getByText("Please enter a valid date")).toBeInTheDocument();
    expect(
      screen.getByText("Please select at least one purpose"),
    ).toBeInTheDocument();
    expect(authApi.submitOnboardingStep).not.toHaveBeenCalled();
  });

  it("uses institute labels and hides the year for institute students", () => {
    const institute = makeUser({
      onboarding: { step: "details" },
      profile: { ...makeUser().profile, role: "institute" },
    });
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(institute),
    });

    expect(screen.getByLabelText("Institute Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Course / batch")).toBeInTheDocument();
    expect(screen.queryByLabelText("Year")).not.toBeInTheDocument();
  });

  it("submits details, then the terms, to finish onboarding", async () => {
    vi.mocked(authApi.submitOnboardingStep)
      .mockResolvedValueOnce(termsStepUser)
      .mockResolvedValueOnce({
        ...termsStepUser,
        onboarding: { step: "done" },
      });
    const { store } = renderWithProviders(<Onboarding />, {
      preloaded: authenticated(detailsStepUser),
    });

    fillDetails();
    submitDetails();

    await screen.findByRole("dialog", { name: "Terms and Conditions" });
    expect(authApi.submitOnboardingStep).toHaveBeenNthCalledWith(1, {
      step: "details",
      institutionName: "ABC College",
      course: "B.Com",
      year: "2",
      dateOfBirth: "2004-03-14",
      purposes: ["exam-prep", "placement"],
    });

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "I have read and agree to the terms",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() =>
      expect(store.getState().auth.user?.onboarding.step).toBe("done"),
    );
    expect(authApi.submitOnboardingStep).toHaveBeenNthCalledWith(2, {
      step: "terms",
      acceptTerms: true,
      termsVersion: "2026-11",
    });
  });

  it("shows field errors returned by the server", async () => {
    vi.mocked(authApi.submitOnboardingStep).mockRejectedValue(
      apiError("VALIDATION_ERROR", 400, [
        { field: "institutionName", message: "Invalid institution name" },
      ]),
    );
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(detailsStepUser),
    });

    fillDetails();
    submitDetails();

    expect(
      await screen.findByText("Invalid institution name"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("goes back to the role step", () => {
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(detailsStepUser),
    });

    fireEvent.click(screen.getByRole("button", { name: "Back" }));

    expect(
      screen.getByRole("heading", { name: "What are you?" }),
    ).toBeInTheDocument();
  });
});

describe("saved details", () => {
  it("shows a summary and opens the terms directly", () => {
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(termsStepUser),
    });

    expect(screen.getByText("ABC College")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Read Carefully Terms and Conditions Then Submit",
      }),
    );

    expect(
      screen.getByRole("dialog", { name: "Terms and Conditions" }),
    ).toBeInTheDocument();
    expect(authApi.submitOnboardingStep).not.toHaveBeenCalled();
  });

  it("lets the user edit the saved details", () => {
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(termsStepUser),
    });

    fireEvent.click(screen.getByRole("button", { name: "Edit Details" }));

    expect(screen.getByLabelText("College Name")).toHaveValue("ABC College");
  });
});

describe("terms modal", () => {
  const scrollMetrics = { scrollHeight: 500, clientHeight: 100 };
  let originalScrollHeight: PropertyDescriptor | undefined;
  let originalClientHeight: PropertyDescriptor | undefined;

  beforeEach(() => {
    originalScrollHeight = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "scrollHeight",
    );
    originalClientHeight = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "clientHeight",
    );
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get: () => scrollMetrics.scrollHeight,
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get: () => scrollMetrics.clientHeight,
    });
  });

  afterEach(() => {
    if (originalScrollHeight)
      Object.defineProperty(
        HTMLElement.prototype,
        "scrollHeight",
        originalScrollHeight,
      );
    else Reflect.deleteProperty(HTMLElement.prototype, "scrollHeight");
    if (originalClientHeight)
      Object.defineProperty(
        HTMLElement.prototype,
        "clientHeight",
        originalClientHeight,
      );
    else Reflect.deleteProperty(HTMLElement.prototype, "clientHeight");
  });

  it("keeps the checkbox and Submit disabled until the text is scrolled to the end", () => {
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(termsStepUser),
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: "Read Carefully Terms and Conditions Then Submit",
      }),
    );

    const checkbox = screen.getByRole("checkbox", {
      name: "I have read and agree to the terms",
    });
    expect(checkbox).toBeDisabled();
    expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();

    fireEvent.scroll(
      screen.getByRole("region", { name: "Terms and Conditions text" }),
      {
        target: { scrollTop: 400 },
      },
    );
    expect(checkbox).toBeEnabled();
    expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();

    fireEvent.click(checkbox);
    expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled();
  });

  it("shows the server error inside the dialog", async () => {
    vi.mocked(authApi.submitOnboardingStep).mockRejectedValue(
      apiError("VALIDATION_ERROR", 400),
    );
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(termsStepUser),
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: "Read Carefully Terms and Conditions Then Submit",
      }),
    );
    fireEvent.scroll(
      screen.getByRole("region", { name: "Terms and Conditions text" }),
      {
        target: { scrollTop: 400 },
      },
    );
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "I have read and agree to the terms",
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please check the form and try again.",
    );
    expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled();
  });
});

describe("age gate", () => {
  const youngDate = () => `${new Date().getUTCFullYear() - 15}-06-15`;

  it("asks for confirmation before sending an underage date of birth", () => {
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(detailsStepUser),
    });

    fillDetails(youngDate());
    submitDetails();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "FocusNest is currently only available for adults 18+.",
    );
    expect(
      screen.getByRole("button", { name: "Delete Account" }),
    ).toBeInTheDocument();
    expect(authApi.submitOnboardingStep).not.toHaveBeenCalled();
  });

  it("withdraws the warning when the date is changed", () => {
    renderWithProviders(<Onboarding />, {
      preloaded: authenticated(detailsStepUser),
    });
    fillDetails(youngDate());
    submitDetails();

    fill("Date of birth", "2004-03-14");

    expect(
      screen.queryByRole("button", { name: "Delete Account" }),
    ).not.toBeInTheDocument();
  });

  it("shows the blocked screen after the server removes the account, and signs out on exit", async () => {
    vi.mocked(authApi.submitOnboardingStep).mockRejectedValue(
      apiError("UNDERAGE", 403),
    );
    setAccessToken("token-1");
    const { store } = renderWithProviders(<Onboarding />, {
      preloaded: authenticated(detailsStepUser),
    });

    fillDetails(youngDate());
    submitDetails();
    fireEvent.click(screen.getByRole("button", { name: "Delete Account" }));

    expect(
      await screen.findByRole("heading", { name: "FocusNest only for adults" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Go to Home" }));
    expect(store.getState().auth.status).toBe("unauthenticated");
  });
});
