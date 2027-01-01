import http from "node:http";
import type { AddressInfo } from "node:net";
import request from "supertest";
import type { Server } from "socket.io";
import { io as connectClient, type Socket } from "socket.io-client";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { app } from "../../src/app";
import { Room } from "../../src/models/Room";
import { createSocketServer } from "../../src/sockets";
import { setIo } from "../../src/sockets/io";
import { clearAllTimers, restoreTimers } from "../../src/sockets/timers";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/db";
import { createUser } from "../helpers/users";

vi.mock("../../src/services/turnstile.service", () => ({
  verifyHumanToken: vi.fn().mockResolvedValue(true),
}));

type TestUser = Awaited<ReturnType<typeof createUser>>;
interface Reply {
  ok: boolean;
  data: { timer: { status: string; phase: string } };
  error: { code: string };
}

let server: http.Server;
let io: Server;
let url: string;
const clients: Socket[] = [];

beforeAll(async () => {
  await connectTestDb();
  server = http.createServer(app);
  io = createSocketServer(server);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  url = `http://localhost:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await io.close();
  setIo(null);
  await disconnectTestDb();
});

beforeEach(clearTestDb);
afterEach(() => {
  clearAllTimers();
  clients.splice(0).forEach((client) => client.disconnect());
});

const next = (client: Socket, event: string) =>
  new Promise<unknown>((resolve) => client.once(event, resolve));

async function connect(token: string) {
  const client = connectClient(url, {
    auth: { token },
    transports: ["websocket"],
  });
  clients.push(client);
  await next(client, "connect");
  return client;
}

const send = (client: Socket, event: string, roomId: string) =>
  client.timeout(2000).emitWithAck(event, { roomId }) as Promise<Reply>;

async function setup() {
  const owner = await createUser(1);
  const friend = await createUser(2);
  const created = await request(app)
    .post("/api/v1/rooms")
    .set("Authorization", `Bearer ${owner.token}`)
    .send({ name: "DSA Grind" });
  const { id, code } = created.body.data.room as { id: string; code: string };
  await request(app)
    .post("/api/v1/rooms/join")
    .set("Authorization", `Bearer ${friend.token}`)
    .send({ code });
  return { owner, friend, roomId: id };
}

async function joinBoth(owner: TestUser, friend: TestUser, roomId: string) {
  const host = await connect(owner.token);
  const guest = await connect(friend.token);
  await send(host, "join-room", roomId);
  await send(guest, "join-room", roomId);
  return { host, guest };
}

describe("room socket", () => {
  it("rejects a bad token", async () => {
    const client = connectClient(url, {
      auth: { token: "nope" },
      transports: ["websocket"],
    });
    clients.push(client);

    const error = (await next(client, "connect_error")) as Error;

    expect(error.message).toBe("UNAUTHORIZED");
  });

  it("lets only the owner run the timer and tells the room", async () => {
    const { owner, friend, roomId } = await setup();
    const { host, guest } = await joinBoth(owner, friend, roomId);

    const denied = await send(guest, "timer-start", roomId);
    expect(denied.error.code).toBe("NOT_ROOM_OWNER");

    const update = next(guest, "timer-update");
    expect((await send(host, "timer-start", roomId)).data.timer.status).toBe(
      "running",
    );
    await update;

    expect((await send(host, "timer-start", roomId)).error.code).toBe(
      "TIMER_BAD_STATE",
    );
    expect((await send(host, "timer-pause", roomId)).data.timer.status).toBe(
      "paused",
    );
    expect((await send(host, "timer-resume", roomId)).data.timer.status).toBe(
      "running",
    );
    expect((await send(host, "timer-reset", roomId)).data.timer.status).toBe(
      "idle",
    );
  });

  it("ends an overdue phase after a restart", async () => {
    const { owner, friend, roomId } = await setup();
    const { guest } = await joinBoth(owner, friend, roomId);
    await Room.updateOne(
      { _id: roomId },
      {
        timer: {
          status: "running",
          phase: "focus",
          startedAt: new Date(Date.now() - 61_000),
          durationMs: 60_000,
          phaseTotalMs: 60_000,
        },
      },
    );

    const ended = next(guest, "timer-phase-ended");
    await restoreTimers();

    expect(await ended).toMatchObject({
      endedPhase: "focus",
      nextPhase: "break",
    });
  });

  it("stops sending updates to a removed member", async () => {
    const { owner, friend, roomId } = await setup();
    const { host, guest } = await joinBoth(owner, friend, roomId);

    const removed = next(guest, "member-removed");
    await request(app)
      .delete(`/api/v1/rooms/${roomId}/members/${friend.id}`)
      .set("Authorization", `Bearer ${owner.token}`);
    await removed;

    const received = vi.fn();
    guest.on("timer-update", received);
    await send(host, "timer-start", roomId);
    await send(guest, "leave-room", roomId);

    expect(received).not.toHaveBeenCalled();
    expect((await send(guest, "join-room", roomId)).error.code).toBe(
      "NOT_ROOM_MEMBER",
    );
  });
});
