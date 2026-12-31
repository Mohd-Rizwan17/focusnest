import mongoose, { Types } from "mongoose";
import { ROOM_LIMITS } from "../config/limits";
import { JoinRequest } from "../models/JoinRequest";
import { ApiError } from "../utils/ApiError";
import { isDuplicateKeyError } from "../utils/mongoErrors";

const alreadyPending = () =>
  new ApiError(
    409,
    "JOIN_REQUEST_PENDING",
    "You have already sent a request to this room",
  );

export const stillPending = () => ({
  status: "pending" as const,
  expiresAt: mongoose.trusted({ $gt: new Date() }),
});

export async function createJoinRequest(
  userId: string,
  roomId: Types.ObjectId,
  wasRemoved: boolean,
) {
  // TTL cleanup runs about once a minute, so an expired request can still block the unique index
  await JoinRequest.deleteMany({
    roomId,
    userId,
    expiresAt: mongoose.trusted({ $lte: new Date() }),
  });
  if (await JoinRequest.exists({ roomId, userId, ...stillPending() })) {
    throw alreadyPending();
  }

  const [userPending, roomPending] = await Promise.all([
    JoinRequest.countDocuments({ userId, ...stillPending() }),
    JoinRequest.countDocuments({ roomId, ...stillPending() }),
  ]);
  if (userPending >= ROOM_LIMITS.maxPendingRequestsPerUser) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "You have too many pending join requests, try again later",
    );
  }
  if (roomPending >= ROOM_LIMITS.maxPendingRequestsPerRoom) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "This room has too many pending requests, try again later",
    );
  }

  const expiresAt = new Date(
    Date.now() + ROOM_LIMITS.joinRequestTtlMin * 60 * 1000,
  );
  try {
    const request = await JoinRequest.create({
      roomId,
      userId,
      wasRemoved,
      expiresAt,
    });
    return { requestId: request.id as string, expiresAt: expiresAt.getTime() };
  } catch (err) {
    if (isDuplicateKeyError(err)) throw alreadyPending();
    throw err;
  }
}

export async function cancelJoinRequest(userId: string, requestId: string) {
  const result = await JoinRequest.updateOne(
    { _id: requestId, userId, ...stillPending() },
    { $set: { status: "cancelled" } },
  );
  if (result.matchedCount === 0) {
    throw new ApiError(404, "JOIN_REQUEST_NOT_FOUND", "Join request not found");
  }
}


export async function declinePendingRequests(
  roomId: string,
  decidedBy: string,
) {
  await JoinRequest.updateMany(
    { roomId, ...stillPending() },
    { $set: { status: "declined", decidedBy, decidedAt: new Date() } },
  );
}

export async function cancelOwnPendingRequest(
  userId: string,
  roomId: Types.ObjectId,
) {
  await JoinRequest.updateMany(
    { roomId, userId, ...stillPending() },
    { $set: { status: "cancelled" } },
  );
}