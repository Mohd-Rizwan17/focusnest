export interface Room {
  id: string;
  name: string;
  code: string;
  visibility: "public" | "private";
  joinPolicy: "open" | "approval";
  ownerId: string;
  memberCount: number;
  maxMembers: number;
  settings: { focusMin: number; breakMin: number };
}

export interface CreateRoomPayload {
  name: string;
  visibility: Room["visibility"];
  joinPolicy: Room["joinPolicy"];
  timer: Room["settings"];
}

export type UpdateRoomPayload = Partial<CreateRoomPayload>;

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

export interface PendingJoin {
  requestId: string;
  expiresAt: number;
}

export type JoinResult =
  { status: "joined"; room: Room } | ({ status: "pending" } & PendingJoin);

export interface JoinRequestItem {
  id: string;
  user: { id: string; name: string; username: string | null };
  wasRemoved: boolean;
}
