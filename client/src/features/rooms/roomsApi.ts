import { api } from "../../lib/axios";
import type { ApiSuccess } from "../auth/types";
import type { CreateRoomPayload, JoinResult, Room, RoomDetails } from "./types";

export const listMyRooms = async () =>
  (await api.get<ApiSuccess<{ items: Room[] }>>("/rooms")).data.data.items;

export const createRoom = async (payload: CreateRoomPayload) =>
  (await api.post<ApiSuccess<{ room: Room }>>("/rooms", payload)).data.data
    .room;

export const joinRoom = async (code: string) =>
  (await api.post<ApiSuccess<JoinResult>>("/rooms/join", { code })).data.data;

export const cancelJoinRequest = async (requestId: string) => {
  await api.delete(`/join-requests/${requestId}`);
};

export const getRoom = async (roomId: string) =>
  (await api.get<ApiSuccess<RoomDetails>>(`/rooms/${roomId}`)).data.data;

export const leaveRoom = async (roomId: string) => {
  await api.post(`/rooms/${roomId}/leave`);
};
