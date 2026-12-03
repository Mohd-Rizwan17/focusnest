import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/axios", () => ({ api: { get: vi.fn().mockResolvedValue({ data: {} }) } }));

async function renderAppAt(path: string) {
  window.history.pushState({}, "", path);
  const { default: AppRoutes } = await import("./AppRoutes");
  render(<AppRoutes />);
}

describe("AppRoutes", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("renders the home page at /", async () => {
    await renderAppAt("/");

    expect(await screen.findByRole("heading", { name: /study together/i })).toBeInTheDocument();
    expect(await screen.findByText("Server is running")).toBeInTheDocument();
  });

  it("renders NotFound for an unknown path", async () => {
    await renderAppAt("/does-not-exist");

    expect(await screen.findByRole("heading", { name: /page not found/i })).toBeInTheDocument();
  });
});
