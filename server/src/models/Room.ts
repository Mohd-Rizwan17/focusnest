import {
  Schema,
  model,
  type HydratedDocument,
  type InferSchemaType,
} from "mongoose";

const memberSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["owner", "member"], default: "member" },
    subject: { type: String },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const roomSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 40,
    },
    code: { type: String, required: true, match: /^\d{6}$/ },
    visibility: {
      type: String,
      enum: ["public", "private"],
      default: "private",
    },
    joinPolicy: { type: String, enum: ["open", "approval"], default: "open" },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    members: { type: [memberSchema], default: [] },
    bannedUserIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
      default: [],
    },
    settings: {
      focusMin: { type: Number, default: 25, min: 5, max: 120 },
      breakMin: { type: Number, default: 5, min: 1, max: 30 },
    },
    timer: {
      status: {
        type: String,
        enum: ["idle", "running", "paused"],
        default: "idle",
      },
      phase: { type: String, enum: ["focus", "break"], default: "focus" },
      startedAt: { type: Date },
      durationMs: { type: Number },
      remainingMs: { type: Number },
      phaseTotalMs: { type: Number },
      cycle: { type: Number, default: 0 },
    },
    status: { type: String, enum: ["active", "closed"], default: "active" },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

roomSchema.index(
  { code: 1 },
  { unique: true, partialFilterExpression: { status: "active" } },
);
roomSchema.index({ "members.userId": 1, status: 1 });
roomSchema.index({ visibility: 1, status: 1, _id: -1 });

export type RoomAttrs = InferSchemaType<typeof roomSchema>;
export type RoomDoc = HydratedDocument<RoomAttrs>;
export const Room = model("Room", roomSchema);
