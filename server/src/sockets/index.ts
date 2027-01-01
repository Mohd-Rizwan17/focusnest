import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { allowedOrigins } from "../config/cors";
import { verifyAccessToken } from "../utils/tokens";
import { registerHandlers } from "./handlers";
import { setIo, userChannel } from "./io";

const MAX_PAYLOAD_BYTES = 10_000;

export function createSocketServer(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: { origin: allowedOrigins, credentials: true },
    maxHttpBufferSize: MAX_PAYLOAD_BYTES,
    serveClient: false,
  });

  io.use((socket, next) => {
    try {
      const { token } = socket.handshake.auth;
      socket.data.userId = verifyAccessToken(String(token));
      next();
    } catch {
      next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (socket) => {
    void socket.join(userChannel(socket.data.userId as string));
    registerHandlers(socket);
  });

  setIo(io);
  return io;
}
