import { act, fireEvent, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as roomsApi from "../features/rooms/roomsApi";
import { server } from "../test/fakeSocket";
import { makeUser } from "../test/fixtures";
import { renderWithProviders } from "../test/utils";
import Room from "./Room";

vi.mock("../features/rooms/roomsApi");

const renderRoom = (userId: string) =>
  renderWithProviders(
    <Routes>
      <Route path="/rooms/:roomId" element={<Room />} />
    </Routes>,
    {
      route: "/rooms/room-1",
      preloaded: {
        auth: { status: "authenticated", user: makeUser({ id: userId }) },
      },
    },
  );

describe("room timer", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    server.reset();
    vi.mocked(roomsApi.listJoinRequests).mockResolvedValue([]);
    vi.mocked(roomsApi.getRoom).mockResolvedValue({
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
      members: [],
    });
  });

  it("lets the owner start the timer", async () => {
    renderRoom("user-1");
    const start = await screen.findByRole("button", { name: "Start focus" });

    await vi.waitFor(() => expect(start).toBeEnabled());
    fireEvent.click(start);

    expect(await screen.findByRole("button", { name: "Pause" })).toBeTruthy();
    expect(screen.getByRole("timer")).toHaveTextContent(/^(25:00|24:59)$/);
    expect(server.sent).toContain("timer-start");
  });

  it("gives a member no controls and tells them when the room closes", async () => {
    renderRoom("user-2");
    expect(await screen.findByText(/Only the owner/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start focus" })).toBeNull();

    act(() => server.trigger("room-closed"));

    expect(screen.getByText("This room has been closed.")).toBeTruthy();
  });
});
