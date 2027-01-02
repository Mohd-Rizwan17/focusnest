import { Room } from "../models/Room";
import { resolveTimer } from "../services/timer.service";
import { logger } from "../utils/logger";
import { endsAt, type TimerState } from "../utils/timer";
import { emitToRoom } from "./io";
import { flushRoom } from "./focus";

const timeouts = new Map<string, NodeJS.Timeout>();

export function clearTimer(roomId: string) {
  clearTimeout(timeouts.get(roomId));
  timeouts.delete(roomId);
}

export function clearAllTimers() {
  for (const roomId of timeouts.keys()) clearTimer(roomId);
}

export function scheduleTimer(roomId: string, timer: TimerState) {
  clearTimer(roomId);
  if (timer.status !== "running") return;

  const delay = Math.max(0, endsAt(timer) - Date.now());
  timeouts.set(
    roomId,
    setTimeout(() => {
      syncTimer(roomId).catch((err: unknown) => {
        logger.error({ err, roomId }, "Failed to end timer phase");
      });
    }, delay),
  );
}

// Applies finished phases, tells the room, and sets the next timeout
export async function syncTimer(roomId: string) {
  const result = await resolveTimer(roomId);
  if (!result) {
    clearTimer(roomId);
    return null;
  }
  if (result.ended.some((change) => change.endedPhase === "focus")) {
    await flushRoom(roomId, result.previous, true);
  }
  for (const change of result.ended) {
    emitToRoom(roomId, "timer-phase-ended", {
      roomId,
      ...change,
      serverNow: Date.now(),
    });
  }
  scheduleTimer(roomId, result.timer);
  return result.timer;
}

// Timeouts live in memory, so they are rebuilt from the database after a restart
export async function restoreTimers() {
  const rooms = await Room.find({
    status: "active",
    "timer.status": "running",
  }).select("_id");
  await Promise.all(rooms.map((room) => syncTimer(room.id as string)));
}
