import { Room } from "../models/Room";
import { ApiError } from "../utils/ApiError";
import { toPublicRoom } from "../utils/publicRoom";
import type { UpdateRoomInput } from "../validators/room";
import { getOwnedRoom } from "./joinDecision.service";
import { declinePendingRequests } from "./joinRequest.service";

const roomNotFound = () =>
  new ApiError(404, "ROOM_NOT_FOUND", "Room not found");

export async function updateRoom(
  ownerId: string,
  roomId: string,
  { timer, ...fields }: UpdateRoomInput,
) {
  await getOwnedRoom(ownerId, roomId);

  // The idle check is part of the filter, so a timer started in between cannot be changed
  const room = await Room.findOneAndUpdate(
    {
      _id: roomId,
      status: "active",
      ownerId,
      ...(timer && { "timer.status": "idle" }),
    },
    {
      $set: {
        ...fields,
        ...(timer && {
          "settings.focusMin": timer.focusMin,
          "settings.breakMin": timer.breakMin,
        }),
        lastActivityAt: new Date(),
      },
    },
    { returnDocument: "after", runValidators: true },
  );
  if (room) return toPublicRoom(room);

  await getOwnedRoom(ownerId, roomId);
  throw new ApiError(
    409,
    "TIMER_BUSY",
    "Reset the timer before changing its duration",
  );
}

export async function closeRoom(ownerId: string, roomId: string) {
  await getOwnedRoom(ownerId, roomId);
  const result = await Room.updateOne(
    { _id: roomId, status: "active", ownerId },
    { $set: { status: "closed", lastActivityAt: new Date() } },
  );
  if (result.matchedCount === 0) throw roomNotFound();
  await declinePendingRequests(roomId, ownerId);
}
