import { Types } from "mongoose";
import { ApiError } from "../utils/ApiError";
import { getOwnedRoom } from "./joinDecision.service";
import { updateWithNewCode } from "./roomCode.service";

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
