export type PresenceState = "focusing" | "break";

export interface Presence {
  sockets: Set<string>;
  state: PresenceState;
  subject: string | null;
}

// Lives in memory, so everyone is offline after a restart until they join again
const rooms = new Map<string, Map<string, Presence>>();

export const getPresence = (roomId: string, userId: string) =>
  rooms.get(roomId)?.get(userId);

// Returns true when this is the user's first socket in the room
export function addSocket(
  roomId: string,
  userId: string,
  socketId: string,
  subject: string | null,
) {
  const room = rooms.get(roomId) ?? new Map<string, Presence>();
  rooms.set(roomId, room);

  const current = room.get(userId);
  if (current) {
    current.sockets.add(socketId);
    return false;
  }
  room.set(userId, {
    sockets: new Set([socketId]),
    state: "focusing",
    subject,
  });
  return true;
}

export function removeUser(roomId: string, userId: string) {
  const room = rooms.get(roomId);
  room?.delete(userId);
  if (room?.size === 0) rooms.delete(roomId);
}

// Returns true when the user has no socket left in the room
export function removeSocket(roomId: string, userId: string, socketId: string) {
  const presence = getPresence(roomId, userId);
  if (!presence?.sockets.delete(socketId) || presence.sockets.size > 0) {
    return false;
  }
  removeUser(roomId, userId);
  return true;
}

export const clearRoom = (roomId: string) => {
  rooms.delete(roomId);
};

export const clearPresence = () => rooms.clear();

export const withPresence = <T extends { userId: string }>(
  roomId: string,
  members: T[],
) =>
  members.map((member) => ({
    ...member,
    state: getPresence(roomId, member.userId)?.state ?? ("offline" as const),
  }));
