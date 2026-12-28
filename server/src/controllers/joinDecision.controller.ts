import type { RequestHandler } from "express";
import { getAuthUserId } from "../middleware/auth";
import * as joinDecisionService from "../services/joinDecision.service";

type RoomParams = { roomId: string };
type RequestParams = { roomId: string; requestId: string };

export const list: RequestHandler<RoomParams> = async (req, res) => {
  const items = await joinDecisionService.listJoinRequests(
    getAuthUserId(req),
    req.params.roomId,
  );
  res.json({ success: true, data: { items } });
};

export const accept: RequestHandler<RequestParams> = async (req, res) => {
  const member = await joinDecisionService.acceptJoinRequest(
    getAuthUserId(req),
    req.params.roomId,
    req.params.requestId,
  );
  res.json({ success: true, data: { member } });
};

export const decline: RequestHandler<RequestParams> = async (req, res) => {
  await joinDecisionService.declineJoinRequest(
    getAuthUserId(req),
    req.params.roomId,
    req.params.requestId,
  );
  res.status(204).end();
};
