type Handler = (payload?: unknown) => void;

const idleTimer = {
  status: "idle",
  phase: "focus",
  startedAt: null,
  durationMs: null,
  phaseTotalMs: null,
  cycle: 0,
};

const handlers = new Map<string, Handler>();

// Tests read what was sent and play the server's part
export const server = {
  sent: [] as string[],
  trigger(event: string, payload?: unknown) {
    handlers.get(event)?.(payload);
  },
  reset() {
    handlers.clear();
    server.sent.length = 0;
  },
};

const reply = (event: string) => {
  server.sent.push(event);
  const timer =
    event === "timer-start"
      ? {
          ...idleTimer,
          status: "running",
          startedAt: Date.now(),
          durationMs: 25 * 60_000,
        }
      : idleTimer;
  return Promise.resolve({
    ok: true,
    data: { timer, serverNow: Date.now() },
  });
};

export function createFakeSocket() {
  const socket = {
    on(event: string, handler: Handler) {
      handlers.set(event, handler);
      if (event === "connect") queueMicrotask(() => handler());
      return socket;
    },
    connect: () => socket,
    disconnect: () => socket,
    timeout: () => ({ emitWithAck: reply }),
  };
  return socket;
}
