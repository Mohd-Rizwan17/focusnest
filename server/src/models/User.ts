import {
  Schema,
  model,
  type HydratedDocument,
  type InferSchemaType,
} from "mongoose";

export const ONBOARDING_STEPS = ["role", "details", "terms", "done"] as const;
export const PROFILE_ROLES = ["school", "college", "institute"] as const;

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    plan: { type: String, enum: ["free", "pro"], default: "free" },
    dailyGoalMin: { type: Number, default: 120, min: 30, max: 480 },
    settings: {
      showInLeaderboard: { type: Boolean, default: true },
      theme: {
        type: String,
        enum: ["system", "light", "dark"],
        default: "system",
      },
    },
    timezone: { type: String, default: "Asia/Kolkata" },
    stats: {
      currentStreak: { type: Number, default: 0 },
      longestStreak: { type: Number, default: 0 },
      lastStreakDay: { type: String },
    },
    securityQuestionId: { type: String, required: true },
    securityAnswerHash: { type: String, required: true, select: false },
    onboarding: {
      step: { type: String, enum: ONBOARDING_STEPS, default: "role" },
      completedAt: { type: Date },
    },
    profile: {
      role: { type: String, enum: PROFILE_ROLES },
      institutionName: { type: String, trim: true, maxlength: 100 },
      classLevel: { type: String },
      course: { type: String, trim: true, maxlength: 60 },
      year: { type: String },
      purposes: { type: [String], default: [] },
    },
    dateOfBirth: { type: Date, select: false },
    termsAcceptedAt: { type: Date },
    termsVersion: { type: String },
    cooldownUntil: { type: Date },
    missCount: {
      day: { type: String },
      count: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

export type UserAttrs = InferSchemaType<typeof userSchema>;
export type UserDoc = HydratedDocument<UserAttrs>;
export const User = model("User", userSchema);
