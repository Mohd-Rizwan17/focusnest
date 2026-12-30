import { useState } from "react";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { parseApiError } from "../../lib/errors";
import { regenerateCode } from "./roomsApi";

interface Props {
  roomId: string;
  onChanged: () => void;
}

export default function NewCodeButton({ roomId, onChanged }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = async () => {
    setError(null);
    setBusy(true);
    try {
      await regenerateCode(roomId);
      onChanged();
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <div className="mt-3 flex flex-col items-start gap-2">
      {error && <Alert variant="error">{error}</Alert>}
      {confirming ? (
        <>
          <p className="text-sm">
            Get a new code? The old code and invite link will stop working.
          </p>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => setConfirming(false)}
              disabled={busy}
            >
              Keep current
            </Button>
            <Button onClick={change} loading={busy} loadingText="Changing...">
              Yes, change
            </Button>
          </div>
        </>
      ) : (
        <Button variant="ghost" onClick={() => setConfirming(true)}>
          New code
        </Button>
      )}
    </div>
  );
}
