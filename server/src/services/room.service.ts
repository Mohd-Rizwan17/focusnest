import mongoose, { Types } from "mongoose";
import { ROOM_LIMITS, getLimits } from "../config/limits";
import { Room, type RoomDoc } from "../models/Room";
import { User } from "../models/User";
import { ApiError } from "../utils/ApiError";
import { isDuplicateKeyError } from "../utils/mongoErrors";
import { toPublicRoom } from "../utils/publicRoom";
import { generateRoomCode } from "../utils/roomCode";
import type { CreateRoomInput, ListPublicQuery } from "../validators/room";
import {
  cancelOwnPendingRequest,
  createJoinRequest,
  declinePendingRequests,
} from "./joinRequest.service";

const CODE_ATTEMPTS = 5;
export const lastSlot = `members.${ROOM_LIMITS.maxMembers - 1}`;

const roomNotFound = () =>
  new ApiError(404, "ROOM_NOT_FOUND", "Room not found");
const notMember = () =>
  new ApiError(403, "NOT_ROOM_MEMBER", "You are not a member of this room");

const isMember = (members: { userId: Types.ObjectId }[], userId: string) =>
  members.some((m) => String(m.userId) === userId);

const isBanned = (ids: Types.ObjectId[], userId: string) =>
  ids.some((id) => String(id) === userId);

async function getUserWithoutCooldown(userId: string) {
  const user = await User.findById(userId).select("plan cooldownUntil");
  if (!user) throw new ApiError(401, "UNAUTHORIZED", "Login required");
  if (user.cooldownUntil && user.cooldownUntil > new Date()) {
    throw new ApiError(
      403,
      "COOLDOWN_ACTIVE",
      "You cannot create or join rooms during the cooldown",
    );
  }
  return user;
}

// shortcut: parallel requests can pass this count by one or two, use a per-user counter if it matters
export async function assertRoomLimit(userId: string, plan: string) {
  const { activeRooms } = getLimits(plan === "pro" ? "pro" : "free");
  const count = await Room.countDocuments({
    "members.userId": userId,
    status: "active",
  });
  if (count >= activeRooms) {
    throw new ApiError(
      403,
      "PLAN_LIMIT_REACHED",
      `You can be in at most ${activeRooms} active rooms`,
    );
  }
}

export async function createRoom(userId: string, input: CreateRoomInput) {
  const user = await getUserWithoutCooldown(userId);
  await assertRoomLimit(userId, user.plan);

  const { timer, ...fields } = input;
  for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
    try {
      const room = await Room.create({
        ...fields,
        settings: timer,
        code: generateRoomCode(),
        ownerId: userId,
        members: [{ userId, role: "owner" }],
      });
      return toPublicRoom(room);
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

export async function listMyRooms(userId: string) {
  const rooms = await Room.find({
    "members.userId": userId,
    status: "active",
  }).sort({ _id: -1 });
  return rooms.map(toPublicRoom);
}

export async function listPublicRooms({ limit, cursor }: ListPublicQuery) {
  const rooms = await Room.find({
    visibility: "public",
    status: "active",
    joinPolicy: "open",
    [lastSlot]: mongoose.trusted({ $exists: false }),
    ...(cursor && {
      _id: mongoose.trusted({ $lt: new Types.ObjectId(cursor) }),
    }),
  })
    .sort({ _id: -1 })
    .limit(limit + 1);

  const page = rooms.slice(0, limit);
  return {
    items: page.map(toPublicRoom),
    nextCursor: rooms.length > limit ? (page.at(-1)!.id as string) : null,
  };
}

const joined = (room: RoomDoc) => ({
  status: "joined" as const,
  room: toPublicRoom(room),
});

async function requestToJoin(userId: string, room: RoomDoc) {
  if (room.members.length >= ROOM_LIMITS.maxMembers) {
    throw new ApiError(403, "ROOM_FULL", "This room is full");
  }
  const request = await createJoinRequest(
    userId,
    room._id,
    isBanned(room.bannedUserIds, userId),
  );
  return { status: "pending" as const, ...request };
}

// Removed users and approval rooms need the owner's permission
const needsApproval = (room: RoomDoc, userId: string) =>
  room.joinPolicy === "approval" || isBanned(room.bannedUserIds, userId);

export async function joinRoomByCode(userId: string, code: string) {
  const user = await getUserWithoutCooldown(userId);
  const room = await Room.findOne({ code, status: "active" });
  if (!room) throw roomNotFound();
  if (isMember(room.members, userId)) return joined(room);
  await assertRoomLimit(userId, user.plan);
  if (needsApproval(room, userId)) return requestToJoin(userId, room);

  const updated = await Room.findOneAndUpdate(
    {
      _id: room._id,
      status: "active",
      joinPolicy: "open",
      "members.userId": mongoose.trusted({ $ne: new Types.ObjectId(userId) }),
      bannedUserIds: mongoose.trusted({ $ne: new Types.ObjectId(userId) }),
      [lastSlot]: mongoose.trusted({ $exists: false }),
    },
    {
      $push: { members: { userId, role: "member" } },
      $set: { lastActivityAt: new Date() },
    },
    { returnDocument: "after" },
  );
    if (updated) {
      await cancelOwnPendingRequest(userId, updated._id);
      return joined(updated);
    }

  // The room changed in between: read it again to find the reason
  const latest = await Room.findOne({ _id: room._id, status: "active" });
  if (!latest) throw roomNotFound();
  if (isMember(latest.members, userId)) return joined(latest);
  if (needsApproval(latest, userId)) return requestToJoin(userId, latest);
  throw new ApiError(403, "ROOM_FULL", "This room is full");
}

export async function getRoomForMember(userId: string, roomId: string) {
  const room = await Room.findOne({ _id: roomId, status: "active" });
  if (!room) throw roomNotFound();
  if (!isMember(room.members, userId)) throw notMember();

  const users = await User.find({
    _id: mongoose.trusted({ $in: room.members.map((m) => m.userId) }),
  }).select("name username");
  const byId = new Map(users.map((u) => [u.id as string, u]));

  return {
    room: toPublicRoom(room),
    members: room.members.map((m) => ({
      userId: String(m.userId),
      name: byId.get(String(m.userId))?.name ?? "Deleted user",
      username: byId.get(String(m.userId))?.username ?? null,
      role: m.role,
      subject: m.subject ?? null,
      joinedAt: m.joinedAt,
    })),
    serverNow: Date.now(),
  };
}

// Ek hi atomic update: member hatao, ownership do, khali room band karo
export async function leaveRoom(userId: string, roomId: string) {
  const uid = new Types.ObjectId(userId);
  const before = await Room.findById(roomId).select("ownerId");
  const result = await Room.updateOne(
    { _id: roomId, status: "active", "members.userId": uid },
    [
      {
        $set: {
          members: {
            $filter: {
              input: "$members",
              cond: { $ne: ["$$this.userId", uid] },
            },
          },
          lastActivityAt: "$$NOW",
        },
      },
      {
        $set: {
          // members join order mein hain, pehla sabse purana
          ownerId: {
            $cond: [
              { $eq: ["$ownerId", uid] },
              { $ifNull: [{ $first: "$members.userId" }, "$ownerId"] },
              "$ownerId",
            ],
          },
          status: {
            $cond: [{ $eq: [{ $size: "$members" }, 0] }, "closed", "$status"],
          },
        },
      },
      {
        $set: {
          members: {
            $map: {
              input: "$members",
              in: {
                $mergeObjects: [
                  "$$this",
                  {
                    role: {
                      $cond: [
                        { $eq: ["$$this.userId", "$ownerId"] },
                        "owner",
                        "member",
                      ],
                    },
                  },
                ],
              },
            },
          },
        },
      },
    ],
    { updatePipeline: true },
  );

  if (result.matchedCount === 0) {
    const exists = await Room.exists({ _id: roomId, status: "active" });
    throw exists ? notMember() : roomNotFound();
  }

  const room = await Room.findOne({ _id: roomId, status: "active" }).select(
    "ownerId",
  );
  // The last member left, so the room closed: nobody can decide its requests now
  if (!room) {
    await declinePendingRequests(roomId, userId);
    return { newOwnerId: null };
  }
  const wasOwner = String(before?.ownerId) === userId;
  return { newOwnerId: wasOwner ? String(room.ownerId) : null };
}