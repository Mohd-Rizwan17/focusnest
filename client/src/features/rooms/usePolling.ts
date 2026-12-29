import { useEffect, useEffectEvent } from "react";

export function usePolling(callback: () => void, enabled: boolean) {
  const onTick = useEffectEvent(callback);

  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") onTick();
    }, 30_000);
    return () => clearInterval(id);
  }, [enabled]);
}
