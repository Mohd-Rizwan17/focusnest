import { Types } from "mongoose";
import { Room } from "../models/Room";
import { ApiError } from "../utils/ApiError";
import { isDuplicateKeyError } from "../utils/mongoErrors";
import { generateRoomCode } from "../utils/roomCode";
import { getOwnedRoom } from "./joinDecision.service";

const CODE_ATTEMPTS = 5;

export async function removeMember(
  ownerId: string,
  roomId: string,
  userId: string,
) {
  await getOwnedRoom(ownerId, roomId);
  const target = new Types.ObjectId(userId);
  if (target.equals(ownerId)) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "You cannot remove yourself. Leave the room instead",
    );
  }

  // Remove, ban and change the code in one update so the old code never works for them
  for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
    try {
      const result = await Room.updateOne(
        { _id: roomId, status: "active", ownerId, "members.userId": target },
        {
          $pull: { members: { userId: target } },
          $addToSet: { bannedUserIds: target },
          $set: { code: generateRoomCode(), lastActivityAt: new Date() },
        },
        { runValidators: true },
      );
      if (result.matchedCount === 0) {
        throw new ApiError(404, "NOT_FOUND", "Member not found");
      }
      return;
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
