import type { Timer } from "./types";

export function getRemainingMs(timer: Timer, now: number, focusMin: number) {
  if (timer.status === "idle") return focusMin * 60_000;
  if (timer.status === "paused") return timer.remainingMs ?? 0;
  const endsAt = (timer.startedAt ?? 0) + (timer.durationMs ?? 0);
  return Math.max(0, endsAt - now);
}

export function formatTime(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}
