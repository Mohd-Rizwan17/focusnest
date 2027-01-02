import { Room, type RoomDoc } from "../models/Room";
import { ApiError } from "../utils/ApiError";
import { toPublicRoom } from "../utils/publicRoom";
import {
  endsAt,
  idleTimer,
  minutesToMs,
  resolvePhases,
  runningPhase,
  type TimerState,
} from "../utils/timer";
import { getOwnedRoom } from "./joinDecision.service";

export type TimerAction = "start" | "pause" | "resume" | "reset";

const badState = (message: string) =>
  new ApiError(409, "TIMER_BAD_STATE", message);

const readTimer = (room: RoomDoc): TimerState => toPublicRoom(room).timer;

const toDocument = (timer: TimerState) => ({
  ...timer,
  startedAt: timer.startedAt === null ? null : new Date(timer.startedAt),
});

// Writes only if the timer is still the one that was read, so two changes cannot overwrite each other
async function saveTimer(room: RoomDoc, next: TimerState) {
  const result = await Room.updateOne(
    {
      _id: room._id,
      status: "active",
      "timer.status": room.timer?.status ?? "idle",
      "timer.startedAt": room.timer?.startedAt ?? null,
    },
    { $set: { timer: toDocument(next), lastActivityAt: new Date() } },
  );
  return result.matchedCount === 1;
}

export async function getTimer(roomId: string) {
  const room = await Room.findOne({ _id: roomId, status: "active" });
  return room ? readTimer(room) : null;
}

export async function resolveTimer(roomId: string) {
  const room = await Room.findOne({ _id: roomId, status: "active" });
  if (!room) return null;

  const current = readTimer(room);
  const { timer, ended } = resolvePhases(
    current,
    room.settings?.breakMin ?? 5,
    Date.now(),
  );
  if (ended.length === 0) return { timer, ended, previous: current };
  // Someone else resolved it first: they also announce the phase change
  if (!(await saveTimer(room, timer))) return resolveTimer(roomId);
  return { timer, ended, previous: current };
}

function nextTimer(
  action: TimerAction,
  timer: TimerState,
  focusMin: number,
  now: number,
): TimerState {
  switch (action) {
    case "start":
      if (timer.status !== "idle") throw badState("The timer is already on");
      return runningPhase("focus", minutesToMs(focusMin), now, timer.cycle);
    case "pause":
      if (timer.status !== "running")
        throw badState("The timer is not running");
      return {
        ...timer,
        status: "paused",
        startedAt: null,
        durationMs: null,
        remainingMs: Math.max(0, endsAt(timer) - now),
      };
    case "resume":
      if (timer.status !== "paused") throw badState("The timer is not paused");
      return {
        ...timer,
        status: "running",
        startedAt: now,
        durationMs: timer.remainingMs,
        remainingMs: null,
      };
    case "reset":
      return idleTimer(0);
  }
}

export async function applyTimerAction(
  userId: string,
  roomId: string,
  action: TimerAction,
) {
  const room = await getOwnedRoom(userId, roomId);
  const timer = nextTimer(
    action,
    readTimer(room),
    room.settings?.focusMin ?? 25,
    Date.now(),
  );
  if (!(await saveTimer(room, timer))) {
    throw badState("The timer just changed, try again");
  }
  return timer;
}
