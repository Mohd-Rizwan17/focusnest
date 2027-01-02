import type { Server } from "socket.io";
import { clearRoom, removeUser } from "./presence";

let io: Server | null = null;

export const setIo = (server: Server | null) => {
  io = server;
};

export const roomChannel = (roomId: string) => `room:${roomId}`;
export const userChannel = (userId: string) => `user:${userId}`;

// All of these do nothing when no socket server is attached, as in REST tests
export function emitToRoom(roomId: string, event: string, payload: object) {
  io?.to(roomChannel(roomId)).emit(event, payload);
}

export function emitToUser(userId: string, event: string, payload: object) {
  io?.to(userChannel(userId)).emit(event, payload);
}

export function dropFromRoom(userId: string, roomId: string) {
  removeUser(roomId, userId);
  io?.in(userChannel(userId)).socketsLeave(roomChannel(roomId));
}

export function emptyRoom(roomId: string) {
  clearRoom(roomId);
  io?.in(roomChannel(roomId)).socketsLeave(roomChannel(roomId));
}
