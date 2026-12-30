import { useCallback, useEffect, useState } from "react";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { parseApiError } from "../../lib/errors";
import { decideJoinRequest, listJoinRequests } from "./roomsApi";
import type { JoinRequestItem } from "./types";
import { usePolling } from "./usePolling";

interface Props {
  roomId: string;
  onAccepted: () => void;
}

export default function JoinRequests({ roomId, onAccepted }: Props) {
  const [items, setItems] = useState<JoinRequestItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(
    () =>
      listJoinRequests(roomId)
        .then((found) => {
          setItems(found);
          setLoadError(null);
        })
        .catch((err) => setLoadError(parseApiError(err).message)),
    [roomId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  usePolling(load, true);

  const decide = async (
    { id, user }: JoinRequestItem,
    decision: "accept" | "decline",
  ) => {
    setActionError(null);
    setBusyId(id);
    try {
      await decideJoinRequest(roomId, id, decision);
      setItems((current) => current.filter((item) => item.id !== id));
      if (decision === "accept") onAccepted();
    } catch (err) {
      const { code, message } = parseApiError(err);
      setActionError(
        code === "PLAN_LIMIT_REACHED"
          ? `${user.name} has reached their active rooms limit.`
          : message,
      );
      if (code === "JOIN_REQUEST_NOT_FOUND") await load();
    } finally {
      setBusyId(null);
    }
  };

  const error = actionError ?? loadError;

  return (
    <section className="mt-6 rounded-card border border-line bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">Join requests ({items.length})</h2>
        <Button variant="ghost" onClick={() => void load()}>
          Refresh
        </Button>
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-muted">No pending requests.</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 text-sm"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span>{item.user.name}</span>
                {item.user.username && (
                  <span className="text-muted">@{item.user.username}</span>
                )}
                {item.wasRemoved && (
                  <span className="text-danger">Removed before</span>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => decide(item, "accept")}
                  disabled={busyId !== null}
                >
                  Accept
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => decide(item, "decline")}
                  disabled={busyId !== null}
                >
                  Decline
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
