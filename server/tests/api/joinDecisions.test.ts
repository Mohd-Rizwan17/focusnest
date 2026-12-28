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

const api = (user: TestUser, method: "get" | "post", path: string) => {
  const agent = request(app);
  return agent[method](`/api/v1/rooms${path}`).set(
    "Authorization",
    `Bearer ${user.token}`,
  );
};

async function pendingRequest() {
  const owner = await createUser(1);
  const friend = await createUser(2);
  const created = await api(owner, "post", "").send({
    name: "DSA Grind",
    joinPolicy: "approval",
  });
  const { id, code } = created.body.data.room;
  const joined = await api(friend, "post", "/join").send({ code });
  const base = `/${id as string}/join-requests`;
  return {
    owner,
    friend,
    roomId: id as string,
    base,
    requestPath: `${base}/${joined.body.data.requestId as string}`,
  };
}

describe("join request decisions", () => {
  it("shows pending requests to the owner only", async () => {
    const { owner, friend, base } = await pendingRequest();

    const res = await api(owner, "get", base);
    expect(res.body.data.items).toMatchObject([
      { user: { id: friend.id, username: "user_2" }, wasRemoved: false },
    ]);
    expect(JSON.stringify(res.body)).not.toContain("@college.edu");
    expect((await api(friend, "get", base)).status).toBe(403);
  });

  it("accepts once and lifts the ban", async () => {
    const { owner, friend, roomId, requestPath } = await pendingRequest();
    await Room.updateOne(
      { _id: roomId },
      { $push: { bannedUserIds: friend.id } },
    );

    const res = await api(owner, "post", `${requestPath}/accept`);
    expect(res.body.data.member).toMatchObject({
      userId: friend.id,
      role: "member",
    });
    const room = await Room.findById(roomId);
    expect(room?.members).toHaveLength(2);
    expect(room?.bannedUserIds).toHaveLength(0);
    expect((await api(owner, "post", `${requestPath}/accept`)).status).toBe(
      404,
    );
  });

  it("declines without adding the member", async () => {
    const { owner, roomId, requestPath } = await pendingRequest();

    expect((await api(owner, "post", `${requestPath}/decline`)).status).toBe(
      204,
    );
    expect((await api(owner, "post", `${requestPath}/accept`)).status).toBe(
      404,
    );
    expect((await Room.findById(roomId))?.members).toHaveLength(1);
  });

  it("keeps the request pending when the requester has no free slot", async () => {
    const { owner, friend, requestPath } = await pendingRequest();
    for (let i = 0; i < 3; i++) {
      await api(friend, "post", "").send({ name: `Room ${i}` });
    }

    const res = await api(owner, "post", `${requestPath}/accept`);
    expect(res.body.error.code).toBe("PLAN_LIMIT_REACHED");
    expect((await JoinRequest.findOne())?.status).toBe("pending");
  });
});
