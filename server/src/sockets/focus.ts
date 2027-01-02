import { recordFocus } from "../services/session.service";
import { getTimer } from "../services/timer.service";
import { logger } from "../utils/logger";
import { endsAt, type TimerState } from "../utils/timer";
import { listPresence, presentRoomIds, type Presence } from "./presence";

const TICK_MS = 60_000;

// Synchronous on purpose, so two flushes can never count the same time
function claimSpan(presence: Presence, timer: TimerState, now: number) {
  const from = Math.max(presence.checkpointAt, timer.startedAt ?? now);
  presence.checkpointAt = Math.max(presence.checkpointAt, now);

  const isFocusing =
    timer.status === "running" &&
    timer.phase === "focus" &&
    presence.state === "focusing";
  const to = Math.min(now, endsAt(timer));
  return isFocusing && to > from ? { from, to } : null;
}

// timer is the one that was in effect since the last checkpoint
async function checkpoint(
  roomId: string,
  userId: string,
  presence: Presence,
  timer: TimerState,
  phaseCompleted = false,
) {
  const span = claimSpan(presence, timer, Date.now());
  const completedAt =
    phaseCompleted &&
    presence.state === "focusing" &&
    presence.joinedAt < endsAt(timer)
      ? endsAt(timer)
      : null;
  if (!span && completedAt === null) return;

  const { subject } = presence;
  try {
    await recordFocus({ userId, roomId, subject, span, completedAt });
  } catch (err) {
    logger.error({ err, roomId, userId }, "Failed to save focus time");
  }
}

export async function checkpointMember(
  roomId: string,
  userId: string,
  presence: Presence,
) {
  try {
    const timer = await getTimer(roomId);
    if (timer) await checkpoint(roomId, userId, presence, timer);
  } catch (err) {
    logger.error({ err, roomId, userId }, "Failed to save focus time");
  }
}

export async function flushRoom(
  roomId: string,
  timer: TimerState,
  phaseCompleted = false,
) {
  await Promise.all(
    listPresence(roomId).map(([userId, presence]) =>
      checkpoint(roomId, userId, presence, timer, phaseCompleted),
    ),
  );
}

export async function flushAll() {
  for (const roomId of presentRoomIds()) {
    try {
      const timer = await getTimer(roomId);
      if (timer) await flushRoom(roomId, timer);
    } catch (err) {
      logger.error({ err, roomId }, "Failed to save focus time");
    }
  }
}

// A crash loses at most one tick of focus time
export function startFocusTicker() {
  const ticker = setInterval(() => void flushAll(), TICK_MS);
  return () => clearInterval(ticker);
}
