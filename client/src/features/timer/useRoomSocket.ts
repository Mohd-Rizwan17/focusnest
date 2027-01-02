import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import { refreshSession } from "../../lib/axios";
import { createSocket } from "../../lib/socket";
import type { SocketReply, Timer, TimerAction } from "./types";

const ACK_TIMEOUT_MS = 10_000;
const CHANGE_EVENTS = [
  "member-joined",
  "member-left",
  "owner-changed",
  "room-updated",
];
const NO_ANSWER = "The server did not respond. Try again.";

interface Callbacks {
  onChange: () => void;
  onExit: (message: string) => void;
}

const ask = <T>(socket: Socket, event: string, payload?: object) =>
  socket
    .timeout(ACK_TIMEOUT_MS)
    .emitWithAck(event, ...(payload ? [payload] : [])) as Promise<
    SocketReply<T>
  >;

export function useRoomSocket(roomId: string, { onChange, onExit }: Callbacks) {
  const [timer, setTimer] = useState<Timer | null>(null);
  // Server time minus this device's time
  const [offset, setOffset] = useState(0);
  const [connected, setConnected] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const changed = useEffectEvent(onChange);
  const exited = useEffectEvent(onExit);

  useEffect(() => {
    const socket = createSocket();
    socketRef.current = socket;
    let disposed = false;
    let refreshed = false;

    const join = async () => {
      try {
        const sentAt = Date.now();
        const time = await ask<{ serverNow: number }>(socket, "time-sync");
        const joined = await ask<{ timer: Timer }>(socket, "join-room", {
          roomId,
        });
        if (disposed) return;
        if (time.ok) {
          // The reply was made about halfway through the round trip
          setOffset(time.data.serverNow - (sentAt + Date.now()) / 2);
        }
        if (!joined.ok) {
          setError(joined.error.message);
          return;
        }
        setTimer(joined.data.timer);
        setError(null);
        setConnected(true);
        // Members may have changed while we were away
        changed();
      } catch {
        if (!disposed) setError(NO_ANSWER);
      }
    };

    socket.on("connect", () => {
      refreshed = false;
      void join();
    });

    socket.on("disconnect", (reason) => {
      setConnected(false);
      // socket.io does not retry by itself when the server closes the link
      if (reason === "io server disconnect") socket.connect();
    });

    socket.on("connect_error", async (err) => {
      setConnected(false);
      if (err.message !== "UNAUTHORIZED" || refreshed) return;
      refreshed = true;
      try {
        await refreshSession();
        if (!disposed) socket.connect();
      } catch {
        setError("Your session has expired. Reload the page.");
      }
    });

    const applyTimer = (event: { roomId: string; timer: Timer }) => {
      if (event.roomId === roomId) setTimer(event.timer);
    };
    socket.on("timer-update", applyTimer);
    socket.on("timer-phase-ended", applyTimer);

    CHANGE_EVENTS.forEach((name) => socket.on(name, () => changed()));

    socket.on("room-closed", () => exited("This room has been closed."));
    socket.on("member-removed", (event: { roomId: string }) => {
      if (event.roomId === roomId) {
        exited("You were removed from this room.");
      }
    });

    return () => {
      disposed = true;
      socket.disconnect();
    };
  }, [roomId]);

  const send = async (action: TimerAction) => {
    const socket = socketRef.current;
    if (!socket) return;
    setPending(true);
    setError(null);
    try {
      const reply = await ask<{ timer: Timer }>(socket, `timer-${action}`, {
        roomId,
      });
      if (reply.ok) setTimer(reply.data.timer);
      else setError(reply.error.message);
    } catch {
      setError(NO_ANSWER);
    } finally {
      setPending(false);
    }
  };

  return { timer, offset, connected, pending, error, send };
}
