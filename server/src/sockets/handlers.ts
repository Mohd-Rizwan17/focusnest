import type { Socket } from "socket.io";
import { ZodError, type ZodType } from "zod";
import { setSubject } from "../services/member.service";
import { getRoomForMember } from "../services/room.service";
import { applyTimerAction, type TimerAction } from "../services/timer.service";
import { ApiError, type ErrorCode } from "../utils/ApiError";
import { logger } from "../utils/logger";
import { presenceSetSchema, roomIdParamSchema } from "../validators/room";
import { checkpointMember, flushRoom } from "./focus";
import { emitToRoom, roomChannel } from "./io";
import { addSocket, getPresence, removeSocket, withPresence } from "./presence";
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

  const goOffline = async (roomId: string) => {
    const left = removeSocket(roomId, userId, socket.id);
    if (!left) return;
    socket.to(roomChannel(roomId)).emit("presence-update", {
      roomId,
      userId,
      state: "offline",
    });
    await checkpointMember(roomId, userId, left);
  };

  on("join-room", roomIdParamSchema, async ({ roomId }) => {
    const { room, members } = await getRoomForMember(userId, roomId);
    const channel = roomChannel(roomId);
    await socket.join(channel);
    const timer = (await syncTimer(roomId)) ?? room.timer;

    // Removed from the room or disconnected while we were reading
    const me = members.find((member) => member.userId === userId);
    if (!me || !socket.rooms.has(channel)) {
      throw new ApiError(
        403,
        "NOT_ROOM_MEMBER",
        "You are not a member of this room",
      );
    }
    const isFirst = addSocket(roomId, userId, socket.id, me.subject);
    const present = withPresence(roomId, members);
    if (isFirst) {
      socket.to(channel).emit("member-joined", {
        roomId,
        member: present.find((member) => member.userId === userId),
      });
    }
    return {
      room: { ...room, timer },
      members: present,
      timer,
      serverNow: Date.now(),
    };
  });

  on("leave-room", roomIdParamSchema, async ({ roomId }) => {
    await goOffline(roomId);
    await socket.leave(roomChannel(roomId));
    return {};
  });

  on("presence-set", presenceSetSchema, async ({ roomId, state, subject }) => {
    const presence = getPresence(roomId, userId);
    if (!presence?.sockets.has(socket.id)) {
      throw new ApiError(403, "NOT_ROOM_MEMBER", "Join the room first");
    }
    // Time so far belongs to the old state and subject
    await checkpointMember(roomId, userId, presence);
    if (subject) {
      await setSubject(userId, roomId, subject);
      presence.subject = subject;
    }
    if (state) presence.state = state;
    emitToRoom(roomId, "presence-update", {
      roomId,
      userId,
      state: presence.state,
      subject: presence.subject,
    });
    return {};
  });

  socket.on("disconnecting", () => {
    const prefix = roomChannel("");
    for (const channel of socket.rooms) {
      if (channel.startsWith(prefix)) {
        void goOffline(channel.slice(prefix.length));
      }
    }
  });

  const timerEvent = (action: TimerAction) =>
    on(`timer-${action}`, roomIdParamSchema, async ({ roomId }) => {
      // A phase may have ended just before this click
      const before = await syncTimer(roomId);
      const timer = await applyTimerAction(userId, roomId, action);
      scheduleTimer(roomId, timer);
      if (before) await flushRoom(roomId, before);
      const update = { timer, serverNow: Date.now() };
      emitToRoom(roomId, "timer-update", { roomId, ...update });
      return update;
    });

  timerEvent("start");
  timerEvent("pause");
  timerEvent("resume");
  timerEvent("reset");
}
