import type { RequestHandler } from "express";
import { getAuthUserId } from "../middleware/auth";
import * as roomSettingsService from "../services/roomSettings.service";
import { emitToRoom, emptyRoom } from "../sockets/io";
import { clearTimer } from "../sockets/timers";
import type { UpdateRoomInput } from "../validators/room";

export const update: RequestHandler<{ roomId: string }> = async (req, res) => {
  const room = await roomSettingsService.updateRoom(
    getAuthUserId(req),
    req.params.roomId,
    req.body as UpdateRoomInput,
  );
  emitToRoom(room.id, "room-updated", { room });
  res.json({ success: true, data: { room } });
};

export const close: RequestHandler<{ roomId: string }> = async (req, res) => {
  const { roomId } = req.params;
  await roomSettingsService.closeRoom(getAuthUserId(req), roomId);
  clearTimer(roomId);
  emitToRoom(roomId, "room-closed", { roomId });
  emptyRoom(roomId);
  res.status(204).end();
};
