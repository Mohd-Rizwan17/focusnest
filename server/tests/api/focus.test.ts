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
import { Session } from "../../src/models/Session";
import { createSocketServer } from "../../src/sockets";
import { setIo } from "../../src/sockets/io";
import { clearPresence, getPresence } from "../../src/sockets/presence";
import { clearAllTimers, syncTimer } from "../../src/sockets/timers";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/db";
import { createUser } from "../helpers/users";

vi.mock("../../src/services/turnstile.service", () => ({
  verifyHumanToken: vi.fn().mockResolvedValue(true),
}));

type TestUser = Awaited<ReturnType<typeof createUser>>;
interface Reply {
  ok: boolean;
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
  clearPresence();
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

const MINUTE = 60_000;

const runFocus = (roomId: string, startedAgoMs: number) =>
  Room.updateOne(
    { _id: roomId },
    {
      timer: {
        status: "running",
        phase: "focus",
        startedAt: new Date(Date.now() - startedAgoMs),
        durationMs: 25 * MINUTE,
        phaseTotalMs: 25 * MINUTE,
      },
    },
  );

// Pretends the member has been in the room for a while
function backdate(roomId: string, userId: string, ms: number) {
  const presence = getPresence(roomId, userId)!;
  presence.joinedAt -= ms;
  presence.checkpointAt -= ms;
}

async function totals(userId: string) {
  const sessions = await Session.find({ userId });
  return {
    focusMs: sessions.reduce((sum, s) => sum + s.focusMs, 0),
    pomodoros: sessions.reduce((sum, s) => sum + s.pomodoros, 0),
  };
}

describe("focus sessions", () => {
  it("saves focus time on pause, but not for a member on break", async () => {
    const { owner, friend, roomId } = await setup();
    const { host, guest } = await joinBoth(owner, friend, roomId);
    await guest
      .timeout(2000)
      .emitWithAck("presence-set", { roomId, state: "break" });
    await runFocus(roomId, 5 * MINUTE);
    backdate(roomId, owner.id, MINUTE);
    backdate(roomId, friend.id, MINUTE);

    await send(host, "timer-pause", roomId);

    const { focusMs, pomodoros } = await totals(owner.id);
    expect(focusMs).toBeGreaterThanOrEqual(MINUTE);
    expect(focusMs).toBeLessThan(2 * MINUTE);
    expect(pomodoros).toBe(0);
    expect((await totals(friend.id)).focusMs).toBe(0);
  });

  it("counts a pomodoro when the focus phase ends", async () => {
    const { owner, friend, roomId } = await setup();
    await joinBoth(owner, friend, roomId);
    await runFocus(roomId, 26 * MINUTE);
    backdate(roomId, owner.id, 3 * MINUTE);

    await syncTimer(roomId);

    const { focusMs, pomodoros } = await totals(owner.id);
    expect(pomodoros).toBe(1);
    // Three minutes in the room, the last one after focus had ended
    expect(Math.round(focusMs / MINUTE)).toBe(2);
    // The friend joined after the phase was already over
    expect((await totals(friend.id)).pomodoros).toBe(0);
  });
});
