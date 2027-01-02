import { useEffect, useState } from "react";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { formatTime, getRemainingMs } from "./time";
import type { useRoomSocket } from "./useRoomSocket";

type Props = ReturnType<typeof useRoomSocket> & {
  focusMin: number;
  isOwner: boolean;
};

export default function TimerCard({
  timer,
  offset,
  connected,
  pending,
  error,
  send,
  focusMin,
  isOwner,
}: Props) {
  const [now, setNow] = useState(() => Date.now());
  const running = timer?.status === "running";

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);

  const isBreak = timer?.phase === "break";
  const label = !timer
    ? "Timer"
    : timer.status === "idle"
      ? "Ready to focus"
      : `${isBreak ? "Break" : "Focus"}${running ? "" : " (paused)"}`;
  // Until the next tick `now` can be older than a timer that just started
  const serverNow = Math.max(now + offset, timer?.startedAt ?? 0);
  const disabled = !connected || pending;

  return (
    <section className="mt-6 flex flex-col items-center gap-3 rounded-card border border-line bg-card p-6">
      <h2
        className={`rounded-full px-3 py-1 text-sm font-medium ${
          isBreak
            ? "bg-break-tint text-break-tint-text"
            : "bg-focus-tint text-focus-tint-text"
        }`}
      >
        {label}
      </h2>
      <p role="timer" className="font-mono text-6xl tabular-nums">
        {timer
          ? formatTime(getRemainingMs(timer, serverNow, focusMin))
          : "--:--"}
      </p>

      {!connected && (
        <p role="status" className="text-sm text-muted">
          Connecting to the room...
        </p>
      )}
      {error && <Alert variant="error">{error}</Alert>}

      {!isOwner ? (
        <p className="text-sm text-muted">Only the owner controls the timer.</p>
      ) : (
        timer && (
          <div className="flex gap-3">
            {timer.status === "idle" ? (
              <Button
                variant="focus"
                onClick={() => send("start")}
                disabled={disabled}
              >
                Start focus
              </Button>
            ) : (
              <>
                <Button
                  variant="focus"
                  onClick={() => send(running ? "pause" : "resume")}
                  disabled={disabled}
                >
                  {running ? "Pause" : "Resume"}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => send("reset")}
                  disabled={disabled}
                >
                  Reset
                </Button>
              </>
            )}
          </div>
        )
      )}
    </section>
  );
}
