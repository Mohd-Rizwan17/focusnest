import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import PageContainer from "../components/layout/PageContainer";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import { joinRoom } from "../features/rooms/roomsApi";
import { parseApiError } from "../lib/errors";

export default function JoinRoom() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isValidCode = /^\d{6}$/.test(code);

  // Link kholte hi join nahi karte, user confirm karta hai
  const handleJoin = async () => {
    setError(null);
    setLoading(true);
    try {
      const room = await joinRoom(code);
      navigate(`/rooms/${room.id}`, { replace: true });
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
            <Button
              onClick={handleJoin}
              loading={loading}
              loadingText="Joining..."
            >
              Join room
            </Button>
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
