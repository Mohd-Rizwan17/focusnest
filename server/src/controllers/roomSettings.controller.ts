import type { RequestHandler } from "express";
import { getAuthUserId } from "../middleware/auth";
import * as roomSettingsService from "../services/roomSettings.service";
import type { UpdateRoomInput } from "../validators/room";

export const update: RequestHandler<{ roomId: string }> = async (req, res) => {
  const room = await roomSettingsService.updateRoom(
    getAuthUserId(req),
    req.params.roomId,
    req.body as UpdateRoomInput,
  );
  res.json({ success: true, data: { room } });
};

export const close: RequestHandler<{ roomId: string }> = async (req, res) => {
  await roomSettingsService.closeRoom(getAuthUserId(req), req.params.roomId);
  res.status(204).end();
};
