import { useEffect, useRef } from "react";

interface TurnstileApi {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ) => string;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
// Backend par TURNSTILE_SECRET_KEY khaali ho to ye token bhi chal jata hai (sirf dev)
export const DEV_HUMAN_TOKEN = "dev-skip";

let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile script load failed"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

const configuredSiteKey = () => {
  const key = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim();
  return key && key !== "change-me" ? key : null;
};

interface Props {
  onToken: (token: string | null) => void;
}

export default function TurnstileWidget({ onToken }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  const siteKey = configuredSiteKey();

  useEffect(() => {
    if (!siteKey) {
      if (import.meta.env.DEV) onTokenRef.current(DEV_HUMAN_TOKEN);
      return;
    }

    let widgetId: string | undefined;
    let cancelled = false;

    loadScript()
      .then(() => {
        if (cancelled || !container.current || !window.turnstile) return;
        widgetId = window.turnstile.render(container.current, {
          sitekey: siteKey,
          callback: (token) => onTokenRef.current(token),
          "expired-callback": () => onTokenRef.current(null),
          "error-callback": () => onTokenRef.current(null),
        });
      })
      .catch(() => onTokenRef.current(null));

    return () => {
      cancelled = true;
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [siteKey]);

  if (!siteKey && !import.meta.env.DEV) {
    return (
      <p role="alert" className="text-xs text-danger">
        Human check is not configured (VITE_TURNSTILE_SITE_KEY). Please contact an administrator.
      </p>
    );
  }

  return siteKey ? <div ref={container} /> : null;
}
