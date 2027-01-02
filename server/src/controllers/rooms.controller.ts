import type { RequestHandler } from "express";
import { getAuthUserId } from "../middleware/auth";
import * as joinRequestService from "../services/joinRequest.service";
import * as roomService from "../services/room.service";
import * as roomCodeService from "../services/roomCode.service";
import { dropFromRoom, emitToRoom } from "../sockets/io";
import { withPresence } from "../sockets/presence";
import {
  listPublicQuerySchema,
  type CreateRoomInput,
} from "../validators/room";

export const create: RequestHandler = async (req, res) => {
  const room = await roomService.createRoom(
    getAuthUserId(req),
    req.body as CreateRoomInput,
  );
  res.status(201).json({ success: true, data: { room } });
};

export const listMine: RequestHandler = async (req, res) => {
  const items = await roomService.listMyRooms(getAuthUserId(req));
  res.json({ success: true, data: { items } });
};

export const listPublic: RequestHandler = async (req, res) => {
  const data = await roomService.listPublicRooms(
    listPublicQuerySchema.parse(req.query),
  );
  res.json({ success: true, data });
};

export const join: RequestHandler = async (req, res) => {
  const data = await roomService.joinRoomByCode(
    getAuthUserId(req),
    (req.body as { code: string }).code,
  );
  res
    .status(data.status === "pending" ? 202 : 200)
    .json({ success: true, data });
};

export const getOne: RequestHandler<{ roomId: string }> = async (req, res) => {
  const data = await roomService.getRoomForMember(
    getAuthUserId(req),
    req.params.roomId,
  );
  const members = withPresence(req.params.roomId, data.members);
  res.json({ success: true, data: { ...data, members } });
};

export const leave: RequestHandler<{ roomId: string }> = async (req, res) => {
  const userId = getAuthUserId(req);
  const { roomId } = req.params;
  const { newOwnerId } = await roomService.leaveRoom(userId, roomId);
  dropFromRoom(userId, roomId);
  emitToRoom(roomId, "member-left", { roomId, userId });
  if (newOwnerId) {
    emitToRoom(roomId, "owner-changed", { roomId, ownerId: newOwnerId });
  }
  res.status(204).end();
};

export const cancelJoinRequest: RequestHandler<{ requestId: string }> = async (
  req,
  res,
) => {
  await joinRequestService.cancelJoinRequest(
    getAuthUserId(req),
    req.params.requestId,
  );
  res.status(204).end();
};

export const regenerateCode: RequestHandler<{ roomId: string }> = async (
  req,
  res,
) => {
  const code = await roomCodeService.regenerateCode(
    getAuthUserId(req),
    req.params.roomId,
  );
  res.json({ success: true, data: { code } });
};