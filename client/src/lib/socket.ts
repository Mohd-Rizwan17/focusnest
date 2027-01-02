import { io } from "socket.io-client";
import { getAccessToken } from "./tokenStore";

// auth is a function, so every reconnect sends the latest token
export const createSocket = () =>
  io(import.meta.env.VITE_SOCKET_URL, {
    auth: (send) => send({ token: getAccessToken() }),
  });
