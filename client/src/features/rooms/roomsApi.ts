import { api } from "../../lib/axios";
import type { ApiSuccess } from "../auth/types";
import type {
  CreateRoomPayload,
  JoinResult,
  Room,
  RoomDetails,
  JoinRequestItem,
  UpdateRoomPayload,
} from "./types";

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

export const listJoinRequests = async (roomId: string) =>
  (
    await api.get<ApiSuccess<{ items: JoinRequestItem[] }>>(
      `/rooms/${roomId}/join-requests`,
    )
  ).data.data.items;

export const decideJoinRequest = async (
  roomId: string,
  requestId: string,
  decision: "accept" | "decline",
) => {
  await api.post(`/rooms/${roomId}/join-requests/${requestId}/${decision}`);
};

export const removeMember = async (roomId: string, userId: string) => {
  await api.delete(`/rooms/${roomId}/members/${userId}`);
};

export const regenerateCode = async (roomId: string) => {
  await api.post(`/rooms/${roomId}/code/regenerate`);
};


export const updateRoom = async (roomId: string, payload: UpdateRoomPayload) =>
  (await api.patch<ApiSuccess<{ room: Room }>>(`/rooms/${roomId}`, payload))
    .data.data.room;

export const closeRoom = async (roomId: string) => {
  await api.delete(`/rooms/${roomId}`);
};