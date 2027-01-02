export interface Timer {
  status: "idle" | "running" | "paused";
  phase: "focus" | "break";
  startedAt: number | null;
  durationMs: number | null;
  remainingMs: number | null; // Set only while paused
  phaseTotalMs: number | null;
  cycle: number;
}

export type TimerAction = "start" | "pause" | "resume" | "reset";

export type SocketReply<T> =
  { ok: true; data: T } | { ok: false; error: { message: string } };
