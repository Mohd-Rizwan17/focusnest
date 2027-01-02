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
import { createSocketServer } from "../../src/sockets";
import { setIo } from "../../src/sockets/io";
import { clearPresence } from "../../src/sockets/presence";
import { clearAllTimers } from "../../src/sockets/timers";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/db";
import { createUser } from "../helpers/users";

vi.mock("../../src/services/turnstile.service", () => ({
  verifyHumanToken: vi.fn().mockResolvedValue(true),
}));

type TestUser = Awaited<ReturnType<typeof createUser>>;
interface Reply {
  ok: boolean;
  data: { members: { userId: string; state: string }[] };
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

const stateOf = (reply: Reply, userId: string) =>
  reply.data.members.find((member) => member.userId === userId)?.state;

describe("room presence", () => {
  it("shows who is online and counts two tabs as one", async () => {
    const { owner, friend, roomId } = await setup();
    const host = await connect(owner.token);
    const alone = await send(host, "join-room", roomId);
    expect(stateOf(alone, friend.id)).toBe("offline");

    const joined = next(host, "member-joined");
    const first = await connect(friend.token);
    await send(first, "join-room", roomId);
    expect(await joined).toMatchObject({
      member: { userId: friend.id, state: "focusing" },
    });

    const second = await connect(friend.token);
    await send(second, "join-room", roomId);
    const updates = vi.fn();
    host.on("presence-update", updates);

    await send(first, "leave-room", roomId);
    // A round trip, so any event sent before it has arrived
    await host.timeout(2000).emitWithAck("time-sync");
    expect(updates).not.toHaveBeenCalled();

    const offline = next(host, "presence-update");
    second.disconnect();
    expect(await offline).toMatchObject({
      userId: friend.id,
      state: "offline",
    });
  });

  it("shares a state and subject change with the room", async () => {
    const { owner, friend, roomId } = await setup();
    const { host, guest } = await joinBoth(owner, friend, roomId);

    const update = next(host, "presence-update");
    const reply = (await guest.timeout(2000).emitWithAck("presence-set", {
      roomId,
      state: "break",
      subject: "React",
    })) as Reply;

    expect(reply.ok).toBe(true);
    expect(await update).toMatchObject({ state: "break", subject: "React" });
  });

  it("tells the room who the new owner is", async () => {
    const { owner, friend, roomId } = await setup();
    const { guest } = await joinBoth(owner, friend, roomId);

    const changed = next(guest, "owner-changed");
    await request(app)
      .post(`/api/v1/rooms/${roomId}/leave`)
      .set("Authorization", `Bearer ${owner.token}`);

    expect(await changed).toMatchObject({ ownerId: friend.id });
  });
});
