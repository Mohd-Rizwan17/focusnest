import { Schema, model } from "mongoose";

// One user, one room, one day, one subject
const sessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    roomId: { type: Schema.Types.ObjectId, ref: "Room", required: true },
    day: { type: String, required: true },
    subject: { type: String, required: true },
    focusMs: { type: Number, default: 0 },
    pomodoros: { type: Number, default: 0 },
    byHour: { type: Map, of: Number },
  },
  { timestamps: true },
);

sessionSchema.index(
  { userId: 1, roomId: 1, day: 1, subject: 1 },
  { unique: true },
);
sessionSchema.index({ userId: 1, day: 1 });
sessionSchema.index({ roomId: 1, day: 1 });

export const Session = model("Session", sessionSchema);
