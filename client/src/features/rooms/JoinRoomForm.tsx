import { useState, type FormEvent } from "react";
import Button from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";
import { parseApiError } from "../../lib/errors";
import { joinRoom } from "./roomsApi";
import type { Room } from "./types";

export default function JoinRoomForm({
  onJoined,
}: {
  onJoined: (room: Room) => void;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code");
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      onJoined(await joinRoom(code));
      setCode("");
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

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
