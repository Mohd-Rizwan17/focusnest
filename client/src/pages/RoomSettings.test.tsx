import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as roomsApi from "../features/rooms/roomsApi";
import type { Room as RoomData } from "../features/rooms/types";
import { makeUser } from "../test/fixtures";
import { renderWithProviders } from "../test/utils";
import Room from "./Room";

vi.mock("../features/rooms/roomsApi");

const room: RoomData = {
  id: "room-1",
  name: "DSA Grind",
  code: "482916",
  visibility: "private",
  joinPolicy: "open",
  ownerId: "user-1",
  memberCount: 1,
  maxMembers: 12,
  settings: { focusMin: 25, breakMin: 5 },
};

const renderOwnerRoom = () =>
  renderWithProviders(
    <Routes>
      <Route path="/rooms" element={<p>rooms list</p>} />
      <Route path="/rooms/:roomId" element={<Room />} />
    </Routes>,
    {
      route: "/rooms/room-1",
      preloaded: {
        auth: { status: "authenticated", user: makeUser({ id: "user-1" }) },
      },
    },
  );

describe("Room settings", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(roomsApi.listJoinRequests).mockResolvedValue([]);
    vi.mocked(roomsApi.getRoom).mockResolvedValue({ room, members: [] });
  });

  it("sends only the changed fields", async () => {
    vi.mocked(roomsApi.updateRoom).mockResolvedValue({
      ...room,
      name: "React Night",
    });
    renderOwnerRoom();

    fireEvent.change(await screen.findByLabelText("Room name"), {
      target: { value: "React Night" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Settings saved.")).toBeTruthy();
    expect(roomsApi.updateRoom).toHaveBeenCalledWith("room-1", {
      name: "React Night",
    });
    expect(screen.getByRole("heading", { name: "React Night" })).toBeTruthy();
  });

  it("closes the room only after confirmation", async () => {
    renderOwnerRoom();

    fireEvent.click(await screen.findByRole("button", { name: "Close room" }));
    expect(roomsApi.closeRoom).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Yes, close" }));

    expect(await screen.findByText("rooms list")).toBeTruthy();
    await waitFor(() =>
      expect(roomsApi.closeRoom).toHaveBeenCalledWith("room-1"),
    );
  });
});
