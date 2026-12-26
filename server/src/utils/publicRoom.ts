import { ROOM_LIMITS } from "../config/limits";
import type { RoomDoc } from "../models/Room";

export function toPublicRoom(room: RoomDoc) {
  return {
    id: room.id as string,
    name: room.name,
    code: room.code,
    visibility: room.visibility,
    joinPolicy: room.joinPolicy,
    ownerId: String(room.ownerId),
    memberCount: room.members.length,
    maxMembers: ROOM_LIMITS.maxMembers,
    settings: {
      focusMin: room.settings?.focusMin ?? 25,
      breakMin: room.settings?.breakMin ?? 5,
    },
    timer: {
      status: room.timer?.status ?? "idle",
      phase: room.timer?.phase ?? "focus",
      startedAt: room.timer?.startedAt?.getTime() ?? null,
      durationMs: room.timer?.durationMs ?? null,
      remainingMs: room.timer?.remainingMs ?? null,
      phaseTotalMs: room.timer?.phaseTotalMs ?? null,
      cycle: room.timer?.cycle ?? 0,
    },
    status: room.status,
    createdAt: room.createdAt,
  };
}
