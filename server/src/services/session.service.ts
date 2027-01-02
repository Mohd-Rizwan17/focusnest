import { Session } from "../models/Session";
import { User } from "../models/User";
import { localTime, splitByHour } from "../utils/time";

interface FocusRecord {
  userId: string;
  roomId: string;
  subject: string | null;
  span: { from: number; to: number } | null;
  completedAt: number | null;
}

export async function recordFocus({
  userId,
  roomId,
  subject,
  span,
  completedAt,
}: FocusRecord) {
  const user = await User.findById(userId).select("timezone");
  if (!user) return;
  const key = { userId, roomId, subject: subject ?? "Other" };
  const slices = span ? splitByHour(span.from, span.to, user.timezone) : [];

  for (const { day, hour, ms } of slices) {
    await Session.updateOne(
      { ...key, day },
      { $inc: { focusMs: ms, [`byHour.${hour}`]: ms } },
      { upsert: true },
    );
  }

  if (completedAt === null) return;
  await Session.updateOne(
    { ...key, day: localTime(completedAt, user.timezone).day },
    { $inc: { pomodoros: 1 } },
    { upsert: true },
  );
}
