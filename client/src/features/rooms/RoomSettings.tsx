import { useState, type FormEvent } from "react";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { SelectField, TextField } from "../../components/ui/TextField";
import { parseApiError } from "../../lib/errors";
import {
  JOIN_OPTIONS,
  VISIBILITY_OPTIONS,
  validateRoomForm,
  type RoomFormValues,
} from "./roomForm";
import { closeRoom, updateRoom } from "./roomsApi";
import type { Room, UpdateRoomPayload } from "./types";

const toValues = (room: Room): RoomFormValues => ({
  name: room.name,
  visibility: room.visibility,
  joinPolicy: room.joinPolicy,
  focusMin: String(room.settings.focusMin),
  breakMin: String(room.settings.breakMin),
});

// Only changed fields are sent: the server rejects a timer change while the timer is running
function getChanges(room: Room, values: RoomFormValues) {
  const changes: UpdateRoomPayload = {};
  const name = values.name.trim();
  const focusMin = Number(values.focusMin);
  const breakMin = Number(values.breakMin);

  if (name !== room.name) changes.name = name;
  if (values.visibility !== room.visibility) {
    changes.visibility = values.visibility === "public" ? "public" : "private";
  }
  if (values.joinPolicy !== room.joinPolicy) {
    changes.joinPolicy = values.joinPolicy === "approval" ? "approval" : "open";
  }
  if (
    focusMin !== room.settings.focusMin ||
    breakMin !== room.settings.breakMin
  ) {
    changes.timer = { focusMin, breakMin };
  }
  return changes;
}

interface Props {
  room: Room;
  onSaved: (room: Room) => void;
  onClosed: () => void;
}

export default function RoomSettings({ room, onSaved, onClosed }: Props) {
  const [values, setValues] = useState(() => toValues(room));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  const changes = getChanges(room, values);
  const hasChanges = Object.keys(changes).length > 0;

  const set = (field: keyof RoomFormValues) => (value: string) => {
    setSaved(false);
    setValues((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validateRoomForm(values);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const updated = await updateRoom(room.id, changes);
      setValues(toValues(updated));
      setSaved(true);
      onSaved(updated);
    } catch (err) {
      setFormError(parseApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const handleClose = async () => {
    setCloseError(null);
    setClosing(true);
    try {
      await closeRoom(room.id);
      onClosed();
    } catch (err) {
      setCloseError(parseApiError(err).message);
      setClosing(false);
    }
  };

  return (
    <details className="mt-6 rounded-card border border-line bg-card p-4">
      <summary className="cursor-pointer font-semibold">Room settings</summary>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-4 flex flex-col gap-4"
      >
        <TextField
          name="name"
          label="Room name"
          value={values.name}
          onChange={set("name")}
          error={errors.name}
          maxLength={40}
        />
        <SelectField
          name="visibility"
          label="Who can find this room"
          value={values.visibility}
          onChange={set("visibility")}
          options={VISIBILITY_OPTIONS}
          placeholder="Choose one"
        />
        <SelectField
          name="joinPolicy"
          label="How people join"
          value={values.joinPolicy}
          onChange={set("joinPolicy")}
          options={JOIN_OPTIONS}
          placeholder="Choose one"
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField
            name="focusMin"
            label="Focus (minutes)"
            type="number"
            inputMode="numeric"
            value={values.focusMin}
            onChange={set("focusMin")}
            error={errors.focusMin}
          />
          <TextField
            name="breakMin"
            label="Break (minutes)"
            type="number"
            inputMode="numeric"
            value={values.breakMin}
            onChange={set("breakMin")}
            error={errors.breakMin}
          />
        </div>

        {formError && <Alert variant="error">{formError}</Alert>}
        {saved && <Alert variant="success">Settings saved.</Alert>}

        <Button
          type="submit"
          className="self-start"
          disabled={!hasChanges}
          loading={saving}
          loadingText="Saving..."
        >
          Save changes
        </Button>
      </form>

      <div className="mt-6 flex flex-col items-start gap-3 border-t border-line pt-4">
        {closeError && <Alert variant="error">{closeError}</Alert>}
        {confirming ? (
          <>
            <p className="text-sm">
              Close this room for everyone? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                onClick={() => setConfirming(false)}
                disabled={closing}
              >
                Keep room
              </Button>
              <Button
                variant="danger"
                onClick={handleClose}
                loading={closing}
                loadingText="Closing..."
              >
                Yes, close
              </Button>
            </div>
          </>
        ) : (
          <Button variant="danger" onClick={() => setConfirming(true)}>
            Close room
          </Button>
        )}
      </div>
    </details>
  );
}
