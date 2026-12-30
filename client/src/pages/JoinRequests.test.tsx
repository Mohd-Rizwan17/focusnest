import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as roomsApi from "../features/rooms/roomsApi";
import { renderWithProviders } from "../test/utils";
import Rooms from "./Rooms";
import { Route, Routes } from "react-router-dom";
import { makeUser } from "../test/fixtures";
import Room from "./Room";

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
  
    it("lets the owner accept a request", async () => {
      vi.mocked(roomsApi.getRoom).mockResolvedValue({
        room: {
          id: "room-1",
          name: "DSA Grind",
          code: "482916",
          visibility: "private",
          joinPolicy: "approval",
          ownerId: "user-1",
          memberCount: 1,
          maxMembers: 12,
          settings: { focusMin: 25, breakMin: 5 },
        },
        members: [],
      });
      vi.mocked(roomsApi.listJoinRequests).mockResolvedValue([
        {
          id: "req-1",
          user: { id: "user-2", name: "Aman", username: "aman" },
          wasRemoved: false,
        },
      ]);
      renderWithProviders(
        <Routes>
          <Route path="/rooms/:roomId" element={<Room />} />
        </Routes>,
        {
          route: "/rooms/room-1",
          preloaded: {
            auth: { status: "authenticated", user: makeUser({ id: "user-1" }) },
          },
        },
      );

      fireEvent.click(await screen.findByRole("button", { name: "Accept" }));

      expect(await screen.findByText("No pending requests.")).toBeTruthy();
      expect(roomsApi.decideJoinRequest).toHaveBeenCalledWith(
        "room-1",
        "req-1",
        "accept",
      );
    });
});
