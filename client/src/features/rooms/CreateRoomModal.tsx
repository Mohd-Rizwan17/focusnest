import { useEffect, useRef, useState, type FormEvent } from "react";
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
import { createRoom } from "./roomsApi";
import type { Room } from "./types";

// const VISIBILITY_OPTIONS = [
//   { id: "private", text: "Only with code" },
//   { id: "public", text: "Anyone" },
// ] as const;

// const JOIN_OPTIONS = [
//   { id: "open", text: "Join directly" },
//   { id: "approval", text: "I approve each request" },
// ] as const;

// const isWholeBetween = (value: string, min: number, max: number) => {
//   const number = Number(value);
//   return Number.isInteger(number) && number >= min && number <= max;
// };

// interface Values {
//   name: string;
//   visibility: string;
//   focusMin: string;
//   breakMin: string;
//   joinPolicy: string;
// }

// function validate({ name, focusMin, breakMin }: Values) {
//   const errors: Record<string, string> = {};
//   const length = name.trim().length;
//   if (length < 3 || length > 40)
//     errors.name = "Room name must be 3 to 40 characters";
//   if (!isWholeBetween(focusMin, 5, 120))
//     errors.focusMin = "Enter 5 to 120 minutes";
//   if (!isWholeBetween(breakMin, 1, 30))
//     errors.breakMin = "Enter 1 to 30 minutes";
//   else if (Number(focusMin) >= 60 && Number(breakMin) < 5) {
//     errors.breakMin =
//       "Break must be at least 5 minutes for a focus of 60 minutes or more";
//   }
//   return errors;
// }

interface Props {
  onClose: () => void;
  onCreated: (room: Room) => void;
}

export default function CreateRoomModal({ onClose, onCreated }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<RoomFormValues>({
    name: "",
    visibility: "private",
    focusMin: "25",
    breakMin: "5",
    joinPolicy: "open",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const set = (field: keyof RoomFormValues) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validateRoomForm(values);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      const room = await createRoom({
        name: values.name.trim(),
        visibility: values.visibility === "public" ? "public" : "private",
        joinPolicy: values.joinPolicy === "approval" ? "approval" : "open",
        timer: {
          focusMin: Number(values.focusMin),
          breakMin: Number(values.breakMin),
        },
      });
      onCreated(room);
    } catch (err) {
      setFormError(parseApiError(err).message);
      setLoading(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="create-room-title"
      onClose={onClose}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-card border border-line bg-card p-0 text-ink backdrop:bg-black/50"
    >
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 p-6"
      >
        <h2 id="create-room-title" className="text-xl font-semibold">
          Create a room
        </h2>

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

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button type="submit" loading={loading} loadingText="Creating...">
            Create room
          </Button>
        </div>
      </form>
    </dialog>
  );
}
