export interface Room {
  id: string;
  name: string;
  code: string;
  visibility: "public" | "private";
  ownerId: string;
  memberCount: number;
  maxMembers: number;
  settings: { focusMin: number; breakMin: number };
}

export interface CreateRoomPayload {
  name: string;
  visibility: Room["visibility"];
  timer: Room["settings"];
}

export interface RoomMember {
  userId: string;
  name: string;
  username: string | null;
  role: "owner" | "member";
}

export interface RoomDetails {
  room: Room;
  members: RoomMember[];
}
