import { useState, type FormEvent } from "react";
import Button from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";
import { parseApiError } from "../../lib/errors";
import PendingRequest from "./PendingRequest";
import { joinRoom } from "./roomsApi";
import type { PendingJoin, Room } from "./types";

export default function JoinRoomForm({
  onJoined,
}: {
  onJoined: (room: Room) => void;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState<PendingJoin | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code");
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      const result = await joinRoom(code);
      if (result.status === "pending") {
        setPending(result);
      } else {
        onJoined(result.room);
        setCode("");
      }
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  if (pending) {
    return (
      <PendingRequest
        code={code}
        request={pending}
        onAccepted={(room) => {
          onJoined(room);
          setPending(null);
          setCode("");
        }}
        onClose={() => setPending(null)}
      />
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex items-start gap-3">
      <TextField
        name="code"
        label="Room code"
        inputMode="numeric"
        maxLength={6}
        value={code}
        onChange={(value) => setCode(value.replace(/\D/g, ""))}
        error={error}
      />
      <Button
        type="submit"
        variant="secondary"
        className="mt-5"
        loading={loading}
      >
        Join
      </Button>
    </form>
  );
}
