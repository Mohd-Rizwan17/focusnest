export interface TimerState {
  status: "idle" | "running" | "paused";
  phase: "focus" | "break";
  startedAt: number | null;
  durationMs: number | null;
  remainingMs: number | null;
  phaseTotalMs: number | null;
  cycle: number;
}

export type Phase = TimerState["phase"];

export const minutesToMs = (minutes: number) => minutes * 60_000;

export const idleTimer = (cycle: number): TimerState => ({
  status: "idle",
  phase: "focus",
  startedAt: null,
  durationMs: null,
  remainingMs: null,
  phaseTotalMs: null,
  cycle,
});

export const runningPhase = (
  phase: Phase,
  totalMs: number,
  startedAt: number,
  cycle: number,
): TimerState => ({
  status: "running",
  phase,
  startedAt,
  durationMs: totalMs,
  remainingMs: null,
  phaseTotalMs: totalMs,
  cycle,
});

export const endsAt = (timer: TimerState) =>
  (timer.startedAt ?? 0) + (timer.durationMs ?? 0);

// Moves a running timer past every phase that is already over, focus then break then idle
export function resolvePhases(
  timer: TimerState,
  breakMin: number,
  now: number,
) {
  let current = timer;
  const ended: { endedPhase: Phase; nextPhase: Phase; timer: TimerState }[] =
    [];

  while (current.status === "running" && endsAt(current) <= now) {
    const endedPhase = current.phase;
    current =
      endedPhase === "focus"
        ? runningPhase(
            "break",
            minutesToMs(breakMin),
            endsAt(current),
            current.cycle + 1,
          )
        : idleTimer(current.cycle);
    ended.push({ endedPhase, nextPhase: current.phase, timer: current });
  }

  return { timer: current, ended };
}
