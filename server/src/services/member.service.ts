import { Types } from "mongoose";
import { ApiError } from "../utils/ApiError";
import { getOwnedRoom } from "./joinDecision.service";
import { updateWithNewCode } from "./roomCode.service";
import { Room } from "../models/Room";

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
  const code = await updateWithNewCode(
    { _id: roomId, status: "active", ownerId, "members.userId": target },
    {
      $pull: { members: { userId: target } },
      $addToSet: { bannedUserIds: target },
    },
  );
  if (!code) throw new ApiError(404, "NOT_FOUND", "Member not found");
}

export async function setSubject(
  userId: string,
  roomId: string,
  subject: string,
) {
  const result = await Room.updateOne(
    { _id: roomId, status: "active", "members.userId": userId },
    { $set: { "members.$.subject": subject } },
  );
  if (result.matchedCount === 0) {
    throw new ApiError(
      403,
      "NOT_ROOM_MEMBER",
      "You are not a member of this room",
    );
  }
}