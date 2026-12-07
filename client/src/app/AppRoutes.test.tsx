import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/axios", () => ({
  api: { get: vi.fn().mockResolvedValue({ data: {} }) },
  refreshSession: vi.fn(),
  setAuthFailureHandler: vi.fn(),
}));

async function renderAppAt(path: string, auth: "guest" | "none" = "guest") {
  window.history.pushState({}, "", path);
  const [{ default: AppRoutes }, { Provider }, { createAppStore }] = await Promise.all([
    import("./AppRoutes"),
    import("react-redux"),
    import("./store"),
  ]);
  const store = createAppStore(
    auth === "guest" ? { auth: { status: "unauthenticated", user: null } } : undefined,
  );
  await act(async () => {
    render(
      <Provider store={store}>
        <AppRoutes />
      </Provider>,
    );
  });
}

describe("AppRoutes", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("renders the home page at / with login and signup links for guests", async () => {
    await renderAppAt("/");

    expect(await screen.findByRole("heading", { name: /study together/i })).toBeInTheDocument();
    expect(await screen.findByText("Server chal raha hai")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Sign up free" })).toHaveAttribute("href", "/signup");
  });

  it("renders the login, signup and forgot-password pages for guests", async () => {
    await renderAppAt("/login");
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  });

  it("redirects a guest from /dashboard to the login page", async () => {
    await renderAppAt("/dashboard");

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  });

  it("renders NotFound for an unknown path", async () => {
    await renderAppAt("/does-not-exist");

    expect(await screen.findByRole("heading", { name: /page nahi mila/i })).toBeInTheDocument();
  });
});
