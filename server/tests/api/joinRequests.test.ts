import { Types } from "mongoose";
import request from "supertest";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { app } from "../../src/app";
import { JoinRequest } from "../../src/models/JoinRequest";
import { Room } from "../../src/models/Room";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/db";
import { createUser } from "../helpers/users";

vi.mock("../../src/services/turnstile.service", () => ({
  verifyHumanToken: vi.fn().mockResolvedValue(true),
}));

beforeAll(async () => {
  await connectTestDb();
  await JoinRequest.init();
});
afterAll(disconnectTestDb);
beforeEach(clearTestDb);

type TestUser = Awaited<ReturnType<typeof createUser>>;

const bearer = (user: TestUser) => `Bearer ${user.token}`;

const join = (user: TestUser, code: string) =>
  request(app)
    .post("/api/v1/rooms/join")
    .set("Authorization", bearer(user))
    .send({ code });

const cancel = (user: TestUser, requestId: string) =>
  request(app)
    .delete(`/api/v1/join-requests/${requestId}`)
    .set("Authorization", bearer(user));

async function approvalRoom() {
  const owner = await createUser(1);
  const res = await request(app)
    .post("/api/v1/rooms")
    .set("Authorization", bearer(owner))
    .send({ name: "DSA Grind" });
  const { id, code } = res.body.data.room;
  await Room.updateOne({ _id: id }, { joinPolicy: "approval" });
  return { id: id as string, code: code as string };
}

const fakeRequests = (count: number, fields: object) =>
  JoinRequest.insertMany(
    Array.from({ length: count }, () => ({
      roomId: new Types.ObjectId(),
      userId: new Types.ObjectId(),
      expiresAt: new Date(Date.now() + 60_000),
      ...fields,
    })),
  );

describe("join requests", () => {
  it("creates one pending request without adding the member", async () => {
    const room = await approvalRoom();
    const friend = await createUser(2);

    const res = await join(friend, room.code);
    expect(res.status).toBe(202);
    expect(res.body.data.status).toBe("pending");
    expect(res.body.data.expiresAt).toBeGreaterThan(Date.now());
    expect((await Room.findById(room.id))?.members).toHaveLength(1);

    const again = await join(friend, room.code);
    expect(again.body.error.code).toBe("JOIN_REQUEST_PENDING");
  });

  it("lets only the requester cancel, then ask again", async () => {
    const room = await approvalRoom();
    const friend = await createUser(2);
    const other = await createUser(3);
    const { requestId } = (await join(friend, room.code)).body.data;

    expect((await cancel(other, requestId)).status).toBe(404);
    expect((await cancel(friend, requestId)).status).toBe(204);
    expect((await cancel(friend, requestId)).status).toBe(404);
    expect((await join(friend, room.code)).status).toBe(202);
  });

  it("replaces an expired request", async () => {
    const room = await approvalRoom();
    const friend = await createUser(2);
    await join(friend, room.code);
    await JoinRequest.updateMany(
      {},
      { expiresAt: new Date(Date.now() - 1000) },
    );

    expect((await join(friend, room.code)).status).toBe(202);
  });

  it("limits pending requests per user and per room", async () => {
    const room = await approvalRoom();
    const friend = await createUser(2);

    await fakeRequests(5, { userId: friend.id });
    expect((await join(friend, room.code)).status).toBe(429);

    await JoinRequest.deleteMany({});
    await fakeRequests(20, { roomId: room.id });
    expect((await join(friend, room.code)).status).toBe(429);
  });
});
