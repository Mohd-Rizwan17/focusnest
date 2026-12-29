import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as roomsApi from "../features/rooms/roomsApi";
import type { Room } from "../features/rooms/types";
import { apiError } from "../test/fixtures";
import { renderWithProviders } from "../test/utils";
import Rooms from "./Rooms";

vi.mock("../features/rooms/roomsApi");

const room: Room = {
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

describe("Rooms", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(roomsApi.listMyRooms).mockResolvedValue([]);
  });

  it("joins with a code and shows the room", async () => {
    vi.mocked(roomsApi.joinRoom).mockResolvedValue({ status: "joined", room });
    renderWithProviders(<Rooms />);
    await screen.findByText(/No rooms yet/);

    fireEvent.change(screen.getByLabelText("Room code"), {
      target: { value: "482916" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Join" }));

    expect(await screen.findByText("DSA Grind")).toBeTruthy();
  });

  it("shows a clear message for a wrong code", async () => {
    vi.mocked(roomsApi.joinRoom).mockRejectedValue(
      apiError("ROOM_NOT_FOUND", 404),
    );
    renderWithProviders(<Rooms />);

    fireEvent.change(screen.getByLabelText("Room code"), {
      target: { value: "111111" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Join" }));

    expect(await screen.findByText(/Room not found/)).toBeTruthy();
  });

  it("validates the form, then creates a room", async () => {
    vi.mocked(roomsApi.createRoom).mockResolvedValue(room);
    renderWithProviders(<Rooms />);
    await screen.findByText(/No rooms yet/);

    fireEvent.click(screen.getByRole("button", { name: "Create room" }));
    const submit = screen.getAllByRole("button", { name: "Create room" })[1]!;
    fireEvent.click(submit);
    expect(
      screen.getByText("Room name must be 3 to 40 characters"),
    ).toBeTruthy();
    expect(roomsApi.createRoom).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Room name"), {
      target: { value: "DSA Grind" },
    });
    fireEvent.click(submit);
    expect(await screen.findByText("DSA Grind")).toBeTruthy();
  });
});
