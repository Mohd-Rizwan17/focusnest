import { fireEvent, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as roomsApi from "../features/rooms/roomsApi";
import type { RoomDetails } from "../features/rooms/types";
import { apiError } from "../test/fixtures";
import { renderWithProviders } from "../test/utils";
import JoinRoom from "./JoinRoom";
import Room from "./Room";

vi.mock("../features/rooms/roomsApi");

const details: RoomDetails = {
  room: {
    id: "room-1",
    name: "DSA Grind",
    code: "482916",
    visibility: "private",
    joinPolicy: "open",
    ownerId: "user-1",
    memberCount: 1,
    maxMembers: 12,
    settings: { focusMin: 25, breakMin: 5 },
  },
  members: [
    {
      userId: "user-1",
      name: "Mohd Rizwan",
      username: "rizwan_dev",
      role: "owner",
    },
  ],
};

const renderAt = (route: string) =>
  renderWithProviders(
    <Routes>
      <Route path="/rooms" element={<p>rooms list</p>} />
      <Route path="/rooms/:roomId" element={<Room />} />
      <Route path="/join/:code" element={<JoinRoom />} />
    </Routes>,
    { route },
  );

describe("Room pages", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(roomsApi.getRoom).mockResolvedValue(details);
  });

  it("shows the invite link and leaves after confirming", async () => {
    renderAt("/rooms/room-1");
    expect(await screen.findByText(/\/join\/482916$/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Leave room" }));
    expect(roomsApi.leaveRoom).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Yes, leave" }));

    expect(await screen.findByText("rooms list")).toBeTruthy();
    expect(roomsApi.leaveRoom).toHaveBeenCalledWith("room-1");
  });

  it("shows an error for a non-member", async () => {
    vi.mocked(roomsApi.getRoom).mockRejectedValue(
      apiError("NOT_ROOM_MEMBER", 403),
    );
    renderAt("/rooms/room-1");
    expect(await screen.findByText(/not a member/)).toBeTruthy();
  });

  it("joins from an invite link only after a click", async () => {
        vi.mocked(roomsApi.joinRoom).mockResolvedValue({
          status: "joined",
          room: details.room,
        });
    renderAt("/join/482916");
    expect(roomsApi.joinRoom).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Join room" }));
    expect(await screen.findByText("DSA Grind")).toBeTruthy();
  });
});
