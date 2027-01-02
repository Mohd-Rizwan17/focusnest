import { RefreshToken } from "../models/RefreshToken";
import { User } from "../models/User";
import { Session } from "../models/Session";

export const findUserByIdentifier = (identifier: string) =>
  User.findOne(
    identifier.includes("@") ? { email: identifier } : { username: identifier },
  );

// Jab Room, Note, Doubt jaise models bante hain, unka data bhi yahin se hatega
export async function deleteUserData(userId: string): Promise<void> {
  await RefreshToken.deleteMany({ userId });
  await Session.deleteMany({ userId });
  await User.deleteOne({ _id: userId });
}
