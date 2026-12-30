import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import * as roomsApi from "../features/rooms/roomsApi";
import { makeUser } from "../test/fixtures";
import { renderWithProviders } from "../test/utils";
import Room from "./Room";

vi.mock("../features/rooms/roomsApi");

const member = (userId: string, name: string, role: "owner" | "member") => ({
  userId,
  name,
  username: null,
  role,
  subject: null,
  joinedAt: new Date().toISOString(),
});

describe("Remove member", () => {
  it("asks for confirmation, then removes", async () => {
    vi.mocked(roomsApi.listJoinRequests).mockResolvedValue([]);
    vi.mocked(roomsApi.getRoom).mockResolvedValue({
      room: {
        id: "room-1",
        name: "DSA Grind",
        code: "482916",
        visibility: "private",
        joinPolicy: "open",
        ownerId: "user-1",
        memberCount: 2,
        maxMembers: 12,
        settings: { focusMin: 25, breakMin: 5 },
      },
      members: [
        member("user-1", "Riz", "owner"),
        member("user-2", "Aman", "member"),
      ],
    });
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

    fireEvent.click(await screen.findByRole("button", { name: "Remove" }));
    expect(roomsApi.removeMember).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Yes, remove" }));

    await waitFor(() =>
      expect(roomsApi.removeMember).toHaveBeenCalledWith("room-1", "user-2"),
    );
  });
});
