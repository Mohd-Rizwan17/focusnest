import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { makeUser } from "../../test/fixtures";
import { renderWithProviders, signedOut } from "../../test/utils";
import GuestRoute from "./GuestRoute";
import ProtectedRoute from "./ProtectedRoute";
import type { RootState } from "../../app/store";

const routes = (
  <Routes>
    <Route element={<GuestRoute />}>
      <Route path="/login" element={<p>login page</p>} />
    </Route>
    <Route element={<ProtectedRoute />}>
      <Route path="/dashboard" element={<p>dashboard page</p>} />
      <Route path="/onboarding" element={<p>onboarding page</p>} />
    </Route>
  </Routes>
);

const signedIn = (step: "role" | "done"): Partial<RootState> => ({
  auth: { status: "authenticated", user: makeUser({ onboarding: { step } }) },
});

describe("route guards", () => {
  it("shows a loader while the session is being restored", () => {
    renderWithProviders(routes, {
      route: "/dashboard",
      preloaded: { auth: { status: "loading", user: null } },
    });

    expect(screen.getByRole("status")).toHaveTextContent("Loading...");
  });

  it("sends guests from a protected page to login", () => {
    renderWithProviders(routes, { route: "/dashboard", preloaded: signedOut });

    expect(screen.getByText("login page")).toBeInTheDocument();
  });

  it("sends a user with unfinished onboarding to /onboarding", () => {
    renderWithProviders(routes, { route: "/dashboard", preloaded: signedIn("role") });

    expect(screen.getByText("onboarding page")).toBeInTheDocument();
  });

  it("sends a finished user away from /onboarding", () => {
    renderWithProviders(routes, { route: "/onboarding", preloaded: signedIn("done") });

    expect(screen.getByText("dashboard page")).toBeInTheDocument();
  });

  it("keeps signed-in users out of the login page", () => {
    renderWithProviders(routes, { route: "/login", preloaded: signedIn("done") });
    expect(screen.getByText("dashboard page")).toBeInTheDocument();
  });

  it("sends a signed-in user with unfinished onboarding from login to onboarding", () => {
    renderWithProviders(routes, { route: "/login", preloaded: signedIn("role") });
    expect(screen.getByText("onboarding page")).toBeInTheDocument();
  });

  it("returns to the page the user wanted before logging in", () => {
    renderWithProviders(routes, {
      route: { pathname: "/login", state: { from: "/dashboard" } },
      preloaded: signedIn("done"),
    });

    expect(screen.getByText("dashboard page")).toBeInTheDocument();
  });
});
