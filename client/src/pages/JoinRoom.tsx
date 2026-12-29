import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import PageContainer from "../components/layout/PageContainer";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import PendingRequest from "../features/rooms/PendingRequest";
import { joinRoom } from "../features/rooms/roomsApi";
import type { PendingJoin } from "../features/rooms/types";
import { parseApiError } from "../lib/errors";

export default function JoinRoom() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState<PendingJoin | null>(null);
  const isValidCode = /^\d{6}$/.test(code);

  // Link kholte hi join nahi karte, user confirm karta hai
  const handleJoin = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await joinRoom(code);
      if (result.status === "joined") {
        navigate(`/rooms/${result.room.id}`, { replace: true });
        return;
      }
      setPending(result);
      setLoading(false);
    } catch (err) {
      setError(parseApiError(err).message);
      setLoading(false);
    }
  };

  return (
    <PageContainer>
      <div className="mx-auto flex max-w-sm flex-col items-start gap-4">
        <h1 className="text-2xl font-semibold">Join a study room</h1>
        {isValidCode ? (
          <>
            <p className="text-muted">
              You are invited to room{" "}
              <span className="font-mono text-ink">{code}</span>.
            </p>
            {error && <Alert variant="error">{error}</Alert>}
            {pending ? (
              <PendingRequest
                code={code}
                request={pending}
                onAccepted={(room) =>
                  navigate(`/rooms/${room.id}`, { replace: true })
                }
                onClose={() => setPending(null)}
              />
            ) : (
              <Button
                onClick={handleJoin}
                loading={loading}
                loadingText="Joining..."
              >
                Join room
              </Button>
            )}
          </>
        ) : (
          <Alert variant="error">This invite link is not valid.</Alert>
        )}
        <Link to="/rooms" className="text-action underline">
          Back to my rooms
        </Link>
      </div>
    </PageContainer>
  );
}
