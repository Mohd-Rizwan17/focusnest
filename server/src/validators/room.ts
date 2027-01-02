import { z } from "zod";
import { ROOM_LIMITS } from "../config/limits";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const focusMin = z.number().int().min(5).max(120);
const breakMin = z.number().int().min(1).max(30);

const hasLongEnoughBreak = (t: { focusMin: number; breakMin: number }) =>
  t.focusMin < ROOM_LIMITS.longFocusMin ||
  t.breakMin >= ROOM_LIMITS.minBreakMinForLongFocus;

const longBreakError = {
  path: ["breakMin"],
  message: `Break must be at least ${ROOM_LIMITS.minBreakMinForLongFocus} minutes for a focus of ${ROOM_LIMITS.longFocusMin} minutes or more`,
};

const timerSchema = z
  .strictObject({
    focusMin: focusMin.default(25),
    breakMin: breakMin.default(5),
  })
  .refine(hasLongEnoughBreak, longBreakError);

const roomName = z
  .string()
  .trim()
  .min(3, "Room name must be at least 3 characters")
  .max(40, "Room name must be at most 40 characters");
const visibility = z.enum(["public", "private"]);
const joinPolicy = z.enum(["open", "approval"]);

export const createRoomSchema = z.strictObject({
  name: roomName,
  visibility: visibility.default("private"),
  joinPolicy: joinPolicy.default("open"),
  timer: timerSchema.prefault({}),
});

export const updateRoomSchema = z
  .strictObject({
    name: roomName.optional(),
    visibility: visibility.optional(),
    joinPolicy: joinPolicy.optional(),
    timer: z
      .strictObject({ focusMin, breakMin })
      .refine(hasLongEnoughBreak, longBreakError)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, "Nothing to update");

export const joinRoomSchema = z.strictObject({
  code: z.string().regex(/^\d{6}$/, "Code must be 6 digits"),
});

export const listPublicQuerySchema = z.strictObject({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: objectId.optional(),
});

export const roomIdParamSchema = z.strictObject({ roomId: objectId });
export const SUBJECTS = [
  "DSA",
  "React",
  "Node",
  "JavaScript",
  "Other",
] as const;

export const presenceSetSchema = z
  .strictObject({
    roomId: objectId,
    state: z.enum(["focusing", "break"]).optional(),
    subject: z.enum(SUBJECTS).optional(),
  })
  .refine((data) => data.state || data.subject, "Nothing to update");
  
export const requestIdParamSchema = z.strictObject({ requestId: objectId });
export const roomMemberParamSchema = z.strictObject({
  roomId: objectId,
  userId: objectId,
});
export const roomRequestParamSchema = z.strictObject({
  roomId: objectId,
  requestId: objectId,
});

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;
export type ListPublicQuery = z.infer<typeof listPublicQuerySchema>;
