import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ServerStatus from "./ServerStatus";
import { api } from "../../lib/axios";

vi.mock("../../lib/axios", () => ({ api: { get: vi.fn() } }));

describe("ServerStatus", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
  });

  it("shows the running message when /health succeeds", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { success: true } });
    render(<ServerStatus />);

    expect(await screen.findByText("Server is running")).toBeInTheDocument();
  });

  it("shows the error message when /health fails", async () => {
    vi.mocked(api.get).mockRejectedValue(new Error("network"));
    render(<ServerStatus />);

    expect(await screen.findByText("Server is not responding")).toBeInTheDocument();
  });
});
