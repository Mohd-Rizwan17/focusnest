import type { RequestHandler } from "express";
import { getAuthUserId } from "../middleware/auth";
import * as memberService from "../services/member.service";
import { dropFromRoom, emitToRoom, emitToUser } from "../sockets/io";

type MemberParams = { roomId: string; userId: string };

export const remove: RequestHandler<MemberParams> = async (req, res) => {
  const { roomId, userId } = req.params;
  await memberService.removeMember(getAuthUserId(req), roomId, userId);
  emitToUser(userId, "member-removed", { roomId, reason: "removed" });
  dropFromRoom(userId, roomId);
  emitToRoom(roomId, "member-left", { roomId, userId });
  res.status(204).end();
};
