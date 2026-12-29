import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as roomsApi from "../features/rooms/roomsApi";
import { renderWithProviders } from "../test/utils";
import Rooms from "./Rooms";

vi.mock("../features/rooms/roomsApi");

describe("Join requests", () => {
  it("shows a waiting state and lets the user cancel", async () => {
    vi.mocked(roomsApi.listMyRooms).mockResolvedValue([]);
    vi.mocked(roomsApi.joinRoom).mockResolvedValue({
      status: "pending",
      requestId: "req-1",
      expiresAt: Date.now() + 600_000,
    });
    renderWithProviders(<Rooms />);

    fireEvent.change(screen.getByLabelText("Room code"), {
      target: { value: "482916" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Join" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Cancel request" }),
    );

    expect(await screen.findByLabelText("Room code")).toBeTruthy();
    expect(roomsApi.cancelJoinRequest).toHaveBeenCalledWith("req-1");
  });
});
