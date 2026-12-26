import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageContainer from "../components/layout/PageContainer";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import CreateRoomModal from "../features/rooms/CreateRoomModal";
import JoinRoomForm from "../features/rooms/JoinRoomForm";
import { listMyRooms } from "../features/rooms/roomsApi";
import type { Room } from "../features/rooms/types";
import { parseApiError } from "../lib/errors";

export default function Rooms() {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    listMyRooms()
      .then((items) => !cancelled && setRooms(items))
      .catch((err) => !cancelled && setError(parseApiError(err).message));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = () => {
    setError(null);
    setAttempt((current) => current + 1);
  };

  const addRoom = (room: Room) =>
    setRooms((current) => [
      room,
      ...(current ?? []).filter((item) => item.id !== room.id),
    ]);

  return (
    <PageContainer>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">My rooms</h1>
        <Button onClick={() => setCreating(true)}>Create room</Button>
      </div>

      <div className="mt-6">
        <JoinRoomForm onJoined={addRoom} />
      </div>

      <div className="mt-6">
        {error ? (
          <div className="flex flex-col items-start gap-3">
            <Alert variant="error">{error}</Alert>
            <Button variant="secondary" onClick={retry}>
              Try again
            </Button>
          </div>
        ) : !rooms ? (
          <p role="status" className="text-muted">
            Loading rooms...
          </p>
        ) : rooms.length === 0 ? (
          <p className="text-muted">
            No rooms yet. Create one or join with a code.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <li
                key={room.id}
                className="rounded-card border border-line bg-card p-4"
              >
                <h2 className="font-semibold">
                  <Link
                    to={`/rooms/${room.id}`}
                    className="text-action hover:underline"
                  >
                    {room.name}
                  </Link>
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {room.memberCount}/{room.maxMembers} members ·{" "}
                  {room.settings.focusMin} min focus, {room.settings.breakMin}{" "}
                  min break
                </p>
                <p className="mt-3 text-sm">
                  Code: <span className="font-mono text-base">{room.code}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {creating && (
        <CreateRoomModal
          onClose={() => setCreating(false)}
          onCreated={(room) => {
            addRoom(room);
            setCreating(false);
          }}
        />
      )}
    </PageContainer>
  );
}
