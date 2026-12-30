import type { UpdateQuery } from "mongoose";
import { Room, type RoomAttrs } from "../models/Room";
import { ApiError } from "../utils/ApiError";
import { isDuplicateKeyError } from "../utils/mongoErrors";
import { generateRoomCode } from "../utils/roomCode";
import { getOwnedRoom } from "./joinDecision.service";

const CODE_ATTEMPTS = 5;

// Retries until the new code is unique among active rooms. null means no room matched
export async function updateWithNewCode(
  filter: Record<string, unknown>,
  update: UpdateQuery<RoomAttrs> = {},
) {
  for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
    const code = generateRoomCode();
    try {
      const result = await Room.updateOne(
        filter,
        { ...update, $set: { code, lastActivityAt: new Date() } },
        { runValidators: true },
      );
      return result.matchedCount === 0 ? null : code;
    } catch (err) {
      if (!isDuplicateKeyError(err)) throw err;
    }
  }
  throw new ApiError(
    409,
    "CONFLICT",
    "Could not create a room code, try again",
  );
}

export async function regenerateCode(ownerId: string, roomId: string) {
  await getOwnedRoom(ownerId, roomId);
  const code = await updateWithNewCode({
    _id: roomId,
    status: "active",
    ownerId,
  });
  if (!code) throw new ApiError(404, "ROOM_NOT_FOUND", "Room not found");
  return code;
}
