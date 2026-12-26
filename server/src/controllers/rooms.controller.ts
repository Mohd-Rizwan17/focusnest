import type { RequestHandler } from "express";
import { getAuthUserId } from "../middleware/auth";
import * as roomService from "../services/room.service";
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
  const room = await roomService.joinRoomByCode(
    getAuthUserId(req),
    (req.body as { code: string }).code,
  );
  res.json({ success: true, data: { status: "joined", room } });
};

export const getOne: RequestHandler<{ roomId: string }> = async (req, res) => {
  const data = await roomService.getRoomForMember(
    getAuthUserId(req),
    req.params.roomId,
  );
  res.json({ success: true, data });
};

export const leave: RequestHandler<{ roomId: string }> = async (req, res) => {
  await roomService.leaveRoom(getAuthUserId(req), req.params.roomId);
  res.status(204).end();
};
