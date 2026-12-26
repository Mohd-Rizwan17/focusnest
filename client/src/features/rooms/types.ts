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
