import { useState } from "react";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { parseApiError } from "../../lib/errors";
import { cancelJoinRequest, listMyRooms } from "./roomsApi";
import type { PendingJoin, Room } from "./types";
import { usePolling } from "./usePolling";

interface Props {
  code: string;
  request: PendingJoin;
  onAccepted: (room: Room) => void;
  onClose: () => void;
}

export default function PendingRequest({
  code,
  request,
  onAccepted,
  onClose,
}: Props) {
  const [expired, setExpired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // No "my request" endpoint: an accepted request shows up in my rooms
  const check = async () => {
    try {
      const room = (await listMyRooms()).find((item) => item.code === code);
      setError(null);
      if (room) onAccepted(room);
      else if (Date.now() >= request.expiresAt) setExpired(true);
    } catch (err) {
      setError(parseApiError(err).message);
    }
  };

  usePolling(check, !expired);

  const checkNow = async () => {
    setBusy(true);
    await check();
    setBusy(false);
  };

  const cancel = async () => {
    setBusy(true);
    try {
      await cancelJoinRequest(request.requestId);
      onClose();
    } catch (err) {
      const { code: errorCode, message } = parseApiError(err);
      if (errorCode === "JOIN_REQUEST_NOT_FOUND") {
        await check();
        setExpired(true);
      } else {
        setError(message);
      }
      setBusy(false);
    }
  };

  if (expired) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Alert variant="error">Your request expired or was not accepted.</Alert>
        <Button variant="secondary" onClick={onClose}>
          OK
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <p role="status">Request sent. Waiting for the room owner to accept.</p>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="flex gap-3">
        <Button onClick={checkNow} disabled={busy}>
          Check status
        </Button>
        <Button variant="secondary" onClick={cancel} disabled={busy}>
          Cancel request
        </Button>
      </div>
    </div>
  );
}
