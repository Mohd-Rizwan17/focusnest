import { RefreshToken } from "../models/RefreshToken";
import { User } from "../models/User";

// Jab Room, Note, Doubt jaise models bante hain, unka data bhi yahin se hatega
export async function deleteUserData(userId: string): Promise<void> {
  await RefreshToken.deleteMany({ userId });
  await User.deleteOne({ _id: userId });
}
