import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import PageContainer from "../components/layout/PageContainer";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import { getRoom, leaveRoom } from "../features/rooms/roomsApi";
import type { RoomDetails } from "../features/rooms/types";
import { parseApiError } from "../lib/errors";
import { useAppSelector } from "../app/hooks";
import JoinRequests from "../features/rooms/JoinRequests";
import MemberList from "../features/rooms/MemberList";
import NewCodeButton from "../features/rooms/NewCodeButton";
import RoomSettings from "../features/rooms/RoomSettings";
import TimerCard from "../features/timer/TimerCard";
import { useRoomSocket } from "../features/timer/useRoomSocket";

export default function Room() {
  const { roomId = "" } = useParams();
  const navigate = useNavigate();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const [details, setDetails] = useState<RoomDetails | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [exitMessage, setExitMessage] = useState<string | null>(null);

  const live = useRoomSocket(roomId, {
    onChange: () => setAttempt((current) => current + 1),
    onExit: setExitMessage,
  });

  useEffect(() => {
    let cancelled = false;
    getRoom(roomId)
      .then((data) => !cancelled && setDetails(data))
      .catch((err) => !cancelled && setLoadError(parseApiError(err).message));
    return () => {
      cancelled = true;
    };
  }, [roomId, attempt]);

  const retry = () => {
    setLoadError(null);
    setAttempt((current) => current + 1);
  };

  if (exitMessage) {
    return (
      <PageContainer>
        <div className="flex flex-col items-start gap-3">
          <Alert variant="error">{exitMessage}</Alert>
          <Link to="/rooms" className="text-action underline">
            Back to my rooms
          </Link>
        </div>
      </PageContainer>
    );
  }

  if (loadError) {
    return (
      <PageContainer>
        <div className="flex flex-col items-start gap-3">
          <Alert variant="error">{loadError}</Alert>
          <Button variant="secondary" onClick={retry}>
            Try again
          </Button>
          <Link to="/rooms" className="text-action underline">
            Back to my rooms
          </Link>
        </div>
      </PageContainer>
    );
  }

  if (!details) {
    return (
      <PageContainer>
        <p role="status" className="text-muted">
          Loading room...
        </p>
      </PageContainer>
    );
  }

  const { room, members } = details;
  const inviteLink = `${window.location.origin}/join/${room.code}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
    } catch {
      window
        .getSelection()
        ?.selectAllChildren(document.getElementById("invite-link")!);
    }
  };

  const handleLeave = async () => {
    setLeaveError(null);
    setLeaving(true);
    try {
      await leaveRoom(room.id);
      navigate("/rooms", { replace: true });
    } catch (err) {
      setLeaveError(parseApiError(err).message);
      setLeaving(false);
    }
  };

  return (
    <PageContainer>
      <Link to="/rooms" className="text-sm text-action underline">
        Back to my rooms
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{room.name}</h1>
      <p className="mt-1 text-muted">
        {room.settings.focusMin} min focus, {room.settings.breakMin} min break.
      </p>

      <TimerCard
        {...live}
        focusMin={room.settings.focusMin}
        isOwner={userId === room.ownerId}
      />

      <section className="mt-6 rounded-card border border-line bg-card p-4">
        <h2 className="font-semibold">Invite friends</h2>
        <p className="mt-2 text-sm">
          Code: <span className="font-mono text-base">{room.code}</span>
        </p>
        <p id="invite-link" className="mt-1 text-sm break-all text-muted">
          {inviteLink}
        </p>
        <Button variant="secondary" className="mt-3" onClick={copyLink}>
          {copied ? "Link copied" : "Copy invite link"}
        </Button>

        {userId === room.ownerId && (
          <NewCodeButton
            roomId={room.id}
            onChanged={() => {
              setCopied(false);
              setAttempt((current) => current + 1);
            }}
          />
        )}
      </section>

      <MemberList
        room={room}
        members={members}
        isOwner={userId === room.ownerId}
        onRemoved={() => {
          setCopied(false);
          setAttempt((current) => current + 1);
        }}
      />

      {userId === room.ownerId && (
        <JoinRequests
          roomId={room.id}
          onAccepted={() => setAttempt((current) => current + 1)}
        />
      )}

      {userId === room.ownerId && (
        <RoomSettings
          room={room}
          onSaved={(updated) => setDetails({ room: updated, members })}
          onClosed={() => navigate("/rooms", { replace: true })}
        />
      )}

      <div className="mt-6 flex flex-col items-start gap-3">
        {leaveError && <Alert variant="error">{leaveError}</Alert>}
        {confirming ? (
          <>
            <p className="text-sm">
              Leave this room? If you are the last member, the room will close.
            </p>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                onClick={() => setConfirming(false)}
                disabled={leaving}
              >
                Stay
              </Button>
              <Button
                variant="danger"
                onClick={handleLeave}
                loading={leaving}
                loadingText="Leaving..."
              >
                Yes, leave
              </Button>
            </div>
          </>
        ) : (
          <Button variant="danger" onClick={() => setConfirming(true)}>
            Leave room
          </Button>
        )}
      </div>
    </PageContainer>
  );
}
