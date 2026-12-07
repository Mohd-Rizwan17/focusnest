import { useRef, useState } from "react";
import { isUsernameAvailable } from "./authApi";

export type UsernameStatus = "idle" | "checking" | "available" | "taken" | "unknown";

// Server par is endpoint ki limit kam hai (auth limiter), isliye sirf blur par check aur result cache
export function useUsernameAvailability() {
  const [status, setStatus] = useState<UsernameStatus>("idle");
  const cache = useRef(new Map<string, boolean>());
  const latest = useRef("");

  const reset = () => setStatus("idle");

  const check = async (rawUsername: string) => {
    const username = rawUsername.trim().toLowerCase();
    latest.current = username;

    const cached = cache.current.get(username);
    if (cached !== undefined) {
      setStatus(cached ? "available" : "taken");
      return;
    }

    setStatus("checking");
    try {
      const available = await isUsernameAvailable(username);
      cache.current.set(username, available);
      if (latest.current === username) setStatus(available ? "available" : "taken");
    } catch {
      if (latest.current === username) setStatus("unknown");
    }
  };

  return { status, check, reset };
}
