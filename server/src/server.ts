import http from "node:http";
import { app } from "./app";
import { env } from "./config/env";
import { connectDb, disconnectDb } from "./config/db";
import { createSocketServer } from "./sockets";
import { flushAll, startFocusTicker } from "./sockets/focus";
import { clearPresence } from "./sockets/presence";
import { clearAllTimers, restoreTimers } from "./sockets/timers";
import { logger } from "./utils/logger";

async function start(): Promise<void> {
  await connectDb();

  const server = http.createServer(app);
  const io = createSocketServer(server);
  await restoreTimers();
  const stopFocusTicker = startFocusTicker();

  server.listen(env.PORT, () => {
    logger.info(`Server running on port http://localhost:${env.PORT}`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    clearAllTimers();
    stopFocusTicker();
    await flushAll();
    // Disconnect handlers must not write after the database is closed
    clearPresence();
    // Closes the socket connections and the HTTP server
    void io.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

start().catch((err: unknown) => {
  logger.error(
    { reason: err instanceof Error ? err.message : String(err) },
    "Failed to start server",
  );
  process.exit(1);
});
