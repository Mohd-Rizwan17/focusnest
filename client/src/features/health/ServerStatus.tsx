import { useEffect, useState } from "react";
import { api } from "../../lib/axios";

type Status = "loading" | "ok" | "error";

export default function ServerStatus() {
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    let cancelled = false;

    api
      .get("/health")
      .then(() => !cancelled && setStatus("ok"))
      .catch(() => !cancelled && setStatus("error"));

    return () => {
      cancelled = true;
    };
  }, []);

  const label = {
    loading: "Server is loading...",
    ok: "Server is running",
    error: "Server is not responding",
  }[status];

  const style = {
    loading: "bg-break-tint text-break-tint-text",
    ok: "bg-focus-tint text-focus-tint-text",
    error: "border border-danger bg-card text-danger",
  }[status];

  return (
    <p role="status" className={`inline-block rounded-full px-3 py-1 text-xs ${style}`}>
      {label}
    </p>
  );
}
