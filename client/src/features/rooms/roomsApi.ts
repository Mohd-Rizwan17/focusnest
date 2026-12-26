import { api } from "../../lib/axios";
import type { ApiSuccess } from "../auth/types";
import type { CreateRoomPayload, Room } from "./types";

export const listMyRooms = async () =>
  (await api.get<ApiSuccess<{ items: Room[] }>>("/rooms")).data.data.items;

export const createRoom = async (payload: CreateRoomPayload) =>
  (await api.post<ApiSuccess<{ room: Room }>>("/rooms", payload)).data.data
    .room;

export const joinRoom = async (code: string) =>
  (await api.post<ApiSuccess<{ room: Room }>>("/rooms/join", { code })).data
    .data.room;
