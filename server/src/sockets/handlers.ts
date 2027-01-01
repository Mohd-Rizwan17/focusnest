import type { Socket } from "socket.io";
import { ZodError, type ZodType } from "zod";
import { getRoomForMember } from "../services/room.service";
import { applyTimerAction, type TimerAction } from "../services/timer.service";
import { ApiError, type ErrorCode } from "../utils/ApiError";
import { logger } from "../utils/logger";
import { roomIdParamSchema } from "../validators/room";
import { emitToRoom, roomChannel } from "./io";
import { scheduleTimer, syncTimer } from "./timers";

const EVENT_LIMIT = { windowMs: 10_000, max: 40 };

type Ack = (response: object) => void;

const failure = (code: ErrorCode, message: string) => ({
  ok: false,
  error: { code, message },
});

function toFailure(err: unknown) {
  if (err instanceof ApiError) return failure(err.code, err.message);
  if (err instanceof ZodError) {
    return failure("VALIDATION_ERROR", "Invalid request data");
  }
  logger.error({ err }, "Unhandled socket error");
  return failure("INTERNAL_ERROR", "Something went wrong");
}

export function registerHandlers(socket: Socket) {
  const userId = socket.data.userId as string;
  let windowStart = Date.now();
  let count = 0;

  const isTooFast = () => {
    if (Date.now() - windowStart > EVENT_LIMIT.windowMs) {
      windowStart = Date.now();
      count = 0;
    }
    return ++count > EVENT_LIMIT.max;
  };

  const on = <T>(
    event: string,
    schema: ZodType<T>,
    handler: (payload: T) => Promise<object>,
  ) => {
    socket.on(event, async (payload: unknown, ack: unknown) => {
      if (typeof ack !== "function") return;
      const reply = ack as Ack;
      if (isTooFast()) {
        reply(failure("RATE_LIMITED", "Too many requests, slow down"));
        return;
      }
      try {
        reply({ ok: true, data: await handler(schema.parse(payload)) });
      } catch (err) {
        reply(toFailure(err));
      }
    });
  };

  socket.on("time-sync", (ack: unknown) => {
    if (typeof ack !== "function" || isTooFast()) return;
    (ack as Ack)({ ok: true, data: { serverNow: Date.now() } });
  });

  on("join-room", roomIdParamSchema, async ({ roomId }) => {
    const { room, members } = await getRoomForMember(userId, roomId);
    await socket.join(roomChannel(roomId));
    const timer = (await syncTimer(roomId)) ?? room.timer;
    return {
      room: { ...room, timer },
      members,
      timer,
      serverNow: Date.now(),
    };
  });

  on("leave-room", roomIdParamSchema, async ({ roomId }) => {
    await socket.leave(roomChannel(roomId));
    return {};
  });

  const timerEvent = (action: TimerAction) =>
    on(`timer-${action}`, roomIdParamSchema, async ({ roomId }) => {
      // A phase may have ended just before this click
      await syncTimer(roomId);
      const timer = await applyTimerAction(userId, roomId, action);
      scheduleTimer(roomId, timer);
      const update = { timer, serverNow: Date.now() };
      emitToRoom(roomId, "timer-update", { roomId, ...update });
      return update;
    });

  timerEvent("start");
  timerEvent("pause");
  timerEvent("resume");
  timerEvent("reset");
}
