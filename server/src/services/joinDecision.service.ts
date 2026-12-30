import mongoose, { Types } from "mongoose";
import { JoinRequest } from "../models/JoinRequest";
import { Room } from "../models/Room";
import { User } from "../models/User";
import { ApiError } from "../utils/ApiError";
import { stillPending } from "./joinRequest.service";
import { assertRoomLimit, lastSlot } from "./room.service";

const requestNotFound = () =>
  new ApiError(404, "JOIN_REQUEST_NOT_FOUND", "Join request not found");
const roomFull = () => new ApiError(403, "ROOM_FULL", "This room is full");

export async function getOwnedRoom(userId: string, roomId: string) {
  const room = await Room.findOne({ _id: roomId, status: "active" });
  if (!room) throw new ApiError(404, "ROOM_NOT_FOUND", "Room not found");
  if (!room.members.some((m) => String(m.userId) === userId)) {
    throw new ApiError(
      403,
      "NOT_ROOM_MEMBER",
      "You are not a member of this room",
    );
  }
  if (String(room.ownerId) !== userId) {
    throw new ApiError(
      403,
      "NOT_ROOM_OWNER",
      "Only the room owner can do this",
    );
  }
  return room;
}

async function assertRequesterHasSlot(userId: string, plan: string) {
  try {
    await assertRoomLimit(userId, plan);
  } catch (err) {
    if (err instanceof ApiError && err.code === "PLAN_LIMIT_REACHED") {
      throw new ApiError(
        403,
        "PLAN_LIMIT_REACHED",
        "This user has reached their active room limit",
      );
    }
    throw err;
  }
}

export async function listJoinRequests(userId: string, roomId: string) {
  await getOwnedRoom(userId, roomId);
  const requests = await JoinRequest.find({ roomId, ...stillPending() }).sort({
    createdAt: 1,
  });

  const users = await User.find({
    _id: mongoose.trusted({ $in: requests.map((r) => r.userId) }),
  }).select("name username profile.role profile.institutionName");
  const byId = new Map(users.map((u) => [u.id as string, u]));

  return requests.flatMap((request) => {
    const user = byId.get(String(request.userId));
    if (!user) return [];
    return {
      id: request.id as string,
      user: {
        id: user.id as string,
        name: user.name,
        username: user.username,
        role: user.profile?.role ?? null,
        institutionName: user.profile?.institutionName ?? null,
      },
      wasRemoved: request.wasRemoved,
      createdAt: request.createdAt,
      expiresAt: request.expiresAt.getTime(),
    };
  });
}

export async function acceptJoinRequest(
  ownerId: string,
  roomId: string,
  requestId: string,
) {
  await getOwnedRoom(ownerId, roomId);
  const request = await JoinRequest.findOne({
    _id: requestId,
    roomId,
    ...stillPending(),
  });
  if (!request) throw requestNotFound();

  const user = await User.findById(request.userId).select("name username plan");
  if (!user) throw requestNotFound();
  await assertRequesterHasSlot(user.id as string, user.plan);

  // Claim the request first so a cancel or a second accept cannot run alongside this one
  const claimed = await JoinRequest.updateOne(
    { _id: request._id, ...stillPending() },
    {
      $set: { status: "accepted", decidedBy: ownerId, decidedAt: new Date() },
    },
  );
  if (claimed.matchedCount === 0) throw requestNotFound();

  const userId = request.userId as Types.ObjectId;
  const room = await Room.findOneAndUpdate(
    {
      _id: roomId,
      status: "active",
      ownerId,
      "members.userId": mongoose.trusted({ $ne: userId }),
      [lastSlot]: mongoose.trusted({ $exists: false }),
    },
    {
      $push: { members: { userId, role: "member" } },
      $pull: { bannedUserIds: userId },
      $set: { lastActivityAt: new Date() },
    },
    { returnDocument: "after" },
  );
  const member = room?.members.find((m) => String(m.userId) === String(userId));
  if (!member) {
    await JoinRequest.updateOne(
      { _id: request._id },
      { $set: { status: "pending" }, $unset: { decidedBy: 1, decidedAt: 1 } },
    );
    throw roomFull();
  }

  return {
    userId: String(userId),
    name: user.name,
    username: user.username,
    role: member.role,
    subject: member.subject ?? null,
    joinedAt: member.joinedAt,
  };
}

export async function declineJoinRequest(
  ownerId: string,
  roomId: string,
  requestId: string,
) {
  await getOwnedRoom(ownerId, roomId);
  const result = await JoinRequest.updateOne(
    { _id: requestId, roomId, ...stillPending() },
    {
      $set: { status: "declined", decidedBy: ownerId, decidedAt: new Date() },
    },
  );
  if (result.matchedCount === 0) throw requestNotFound();
}
