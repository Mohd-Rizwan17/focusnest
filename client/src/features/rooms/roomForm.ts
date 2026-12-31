export const VISIBILITY_OPTIONS = [
  { id: "private", text: "Only with code" },
  { id: "public", text: "Anyone" },
] as const;

export const JOIN_OPTIONS = [
  { id: "open", text: "Join directly" },
  { id: "approval", text: "I approve each request" },
] as const;

export interface RoomFormValues {
  name: string;
  visibility: string;
  focusMin: string;
  breakMin: string;
  joinPolicy: string;
}

const isWholeBetween = (value: string, min: number, max: number) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max;
};

export function validateRoomForm({ name, focusMin, breakMin }: RoomFormValues) {
  const errors: Record<string, string> = {};
  const length = name.trim().length;
  if (length < 3 || length > 40)
    errors.name = "Room name must be 3 to 40 characters";
  if (!isWholeBetween(focusMin, 5, 120))
    errors.focusMin = "Enter 5 to 120 minutes";
  if (!isWholeBetween(breakMin, 1, 30))
    errors.breakMin = "Enter 1 to 30 minutes";
  else if (Number(focusMin) >= 60 && Number(breakMin) < 5) {
    errors.breakMin =
      "Break must be at least 5 minutes for a focus of 60 minutes or more";
  }
  return errors;
}
