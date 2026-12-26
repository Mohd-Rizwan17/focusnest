import { randomInt } from "node:crypto";

export const generateRoomCode = (): string =>
  String(randomInt(0, 1_000_000)).padStart(6, "0");
