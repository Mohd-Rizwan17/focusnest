import { useState } from "react";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { parseApiError } from "../../lib/errors";
import { removeMember } from "./roomsApi";
import type { RoomDetails } from "./types";

interface Props extends Pick<RoomDetails, "room" | "members"> {
  isOwner: boolean;
  onRemoved: () => void;
}

export default function MemberList({
  room,
  members,
  isOwner,
  onRemoved,
}: Props) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async (userId: string) => {
    setError(null);
    setBusy(true);
    try {
      await removeMember(room.id, userId);
      onRemoved();
    } catch (err) {
      const { code, message } = parseApiError(err);
      if (code === "NOT_FOUND") onRemoved();
      else setError(message);
    } finally {
      setBusy(false);
      setConfirmId(null);
    }
  };

  return (
    <section className="mt-6 rounded-card border border-line bg-card p-4">
      <h2 className="font-semibold">
        Members ({members.length}/{room.maxMembers})
      </h2>
      {error && <Alert variant="error">{error}</Alert>}
      <ul className="mt-2 flex flex-col gap-2">
        {members.map((member) => (
          <li
            key={member.userId}
            className="flex flex-wrap items-center gap-2 text-sm"
          >
            <span>{member.name}</span>
            {member.username && (
              <span className="text-muted">@{member.username}</span>
            )}
            {member.role === "owner" && (
              <span className="rounded-full bg-action-tint px-2 py-0.5 text-xs text-action-tint-text">
                Owner
              </span>
            )}
            {isOwner && member.userId !== room.ownerId && (
              <div className="ml-auto flex items-center gap-2">
                {confirmId === member.userId ? (
                  <>
                    <span>Remove? The room code will change.</span>
                    <Button
                      variant="secondary"
                      onClick={() => setConfirmId(null)}
                      disabled={busy}
                    >
                      Keep
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => remove(member.userId)}
                      loading={busy}
                      loadingText="Removing..."
                    >
                      Yes, remove
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    onClick={() => setConfirmId(member.userId)}
                    disabled={busy}
                  >
                    Remove
                  </Button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
