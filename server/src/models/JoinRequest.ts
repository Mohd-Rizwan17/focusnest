import { Schema, model } from "mongoose";

const joinRequestSchema = new Schema(
  {
    roomId: { type: Schema.Types.ObjectId, ref: "Room", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["pending", "accepted", "declined", "cancelled"],
      default: "pending",
    },
    wasRemoved: { type: Boolean, default: false },
    decidedBy: { type: Schema.Types.ObjectId, ref: "User" },
    decidedAt: { type: Date },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: true },
);

joinRequestSchema.index(
  { roomId: 1, userId: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } },
);
joinRequestSchema.index({ roomId: 1, status: 1 });
joinRequestSchema.index({ userId: 1, status: 1 });

export const JoinRequest = model("JoinRequest", joinRequestSchema);
