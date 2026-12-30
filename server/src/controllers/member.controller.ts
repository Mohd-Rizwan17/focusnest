import type { RequestHandler } from "express";
import { getAuthUserId } from "../middleware/auth";
import * as memberService from "../services/member.service";

type MemberParams = { roomId: string; userId: string };

export const remove: RequestHandler<MemberParams> = async (req, res) => {
  await memberService.removeMember(
    getAuthUserId(req),
    req.params.roomId,
    req.params.userId,
  );
  res.status(204).end();
};
