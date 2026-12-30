import { z } from "zod";
import { ROOM_LIMITS } from "../config/limits";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

const timerSchema = z
  .strictObject({
    focusMin: z.number().int().min(5).max(120).default(25),
    breakMin: z.number().int().min(1).max(30).default(5),
  })
  .refine(
    (t) =>
      t.focusMin < ROOM_LIMITS.longFocusMin ||
      t.breakMin >= ROOM_LIMITS.minBreakMinForLongFocus,
    {
      path: ["breakMin"],
      message: `Break must be at least ${ROOM_LIMITS.minBreakMinForLongFocus} minutes for a focus of ${ROOM_LIMITS.longFocusMin} minutes or more`,
    },
  );

export const createRoomSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(3, "Room name must be at least 3 characters")
    .max(40, "Room name must be at most 40 characters"),
  visibility: z.enum(["public", "private"]).default("private"),
  joinPolicy: z.enum(["open", "approval"]).default("open"),
  timer: timerSchema.prefault({}),
});

export const joinRoomSchema = z.strictObject({
  code: z.string().regex(/^\d{6}$/, "Code must be 6 digits"),
});

export const listPublicQuerySchema = z.strictObject({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: objectId.optional(),
});

export const roomIdParamSchema = z.strictObject({ roomId: objectId });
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
export type ListPublicQuery = z.infer<typeof listPublicQuerySchema>;
