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
import { Room } from "../../src/models/Room";
import { User } from "../../src/models/User";
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/db";
import { createUser } from "../helpers/users";

vi.mock("../../src/services/turnstile.service", () => ({
  verifyHumanToken: vi.fn().mockResolvedValue(true),
}));

beforeAll(connectTestDb);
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

const create = (user: TestUser, body: object = {}) =>
  api(user, "post", "").send({ name: "DSA Grind", ...body });

const join = (user: TestUser, code: string) =>
  api(user, "post", "/join").send({ code });

describe("rooms", () => {
  it("needs login and finished onboarding", async () => {
    expect((await request(app).get("/api/v1/rooms")).status).toBe(401);
    const user = await createUser(1);
    await User.updateOne({ _id: user.id }, { "onboarding.step": "terms" });
    const res = await api(user, "get", "");
    expect(res.body.error.code).toBe("ONBOARDING_REQUIRED");
  });

  it("creates with defaults, validates, and enforces limit and cooldown", async () => {
    const user = await createUser(1);
    const first = await create(user);
    expect(first.status).toBe(201);
    expect(first.body.data.room.code).toMatch(/^\d{6}$/);
    expect(first.body.data.room.settings).toEqual({
      focusMin: 25,
      breakMin: 5,
    });

    const bad = await create(user, { timer: { focusMin: 60, breakMin: 3 } });
    expect(bad.status).toBe(400);

    await create(user);
    await create(user);
    expect((await create(user)).body.error.code).toBe("PLAN_LIMIT_REACHED");

    await User.updateOne(
      { _id: user.id },
      { cooldownUntil: new Date(Date.now() + 60_000) },
    );
    expect((await create(user)).body.error.code).toBe("COOLDOWN_ACTIVE");
  });

  it("joins once, hides banned and unknown rooms, rejects when full", async () => {
    const owner = await createUser(1);
    const friend = await createUser(2);
    const { id, code } = (await create(owner)).body.data.room;

    expect((await join(friend, code)).body.data.room.memberCount).toBe(2);
    expect((await join(friend, code)).body.data.room.memberCount).toBe(2);
    const wrong = code === "000000" ? "111111" : "000000";
    expect((await join(friend, wrong)).body.error.code).toBe("ROOM_NOT_FOUND");

    const other = await createUser(3);
    await Room.updateOne({ _id: id }, { $push: { bannedUserIds: other.id } });
    expect((await join(other, code)).body.error.code).toBe("ROOM_NOT_FOUND");

    await Room.updateOne(
      { _id: id },
      {
        $push: {
          members: {
            $each: Array.from({ length: 10 }, () => ({ userId: owner.id })),
          },
        },
      },
    );
    const late = await createUser(4);
    expect((await join(late, code)).body.error.code).toBe("ROOM_FULL");
  });

  it("lists public rooms with a cursor", async () => {
    const owner = await createUser(1);
    await create(owner, { name: "First", visibility: "public" });
    await create(owner, { name: "Second", visibility: "public" });
    await create(owner, { name: "Hidden" });

    const page1 = await api(owner, "get", "/public?limit=1");
    expect(page1.body.data.items[0].name).toBe("Second");
    const page2 = await api(
      owner,
      "get",
      `/public?limit=1&cursor=${page1.body.data.nextCursor}`,
    );
    expect(page2.body.data.items[0].name).toBe("First");
    expect(page2.body.data.nextCursor).toBeNull();
    expect((await api(owner, "get", "")).body.data.items).toHaveLength(3);
  });

  it("shows members without email, then handles leave", async () => {
    const owner = await createUser(1);
    const friend = await createUser(2);
    const { id, code } = (await create(owner)).body.data.room;
    expect((await api(friend, "get", `/${id}`)).body.error.code).toBe(
      "NOT_ROOM_MEMBER",
    );
    await join(friend, code);

    const view = await api(friend, "get", `/${id}`);
    expect(view.body.data.members).toHaveLength(2);
    expect(JSON.stringify(view.body)).not.toContain("@college.edu");

    expect((await api(owner, "post", `/${id}/leave`)).status).toBe(204);
    const after = await api(friend, "get", `/${id}`);
    expect(after.body.data.room.ownerId).toBe(friend.id);
    expect(after.body.data.members).toMatchObject([
      { userId: friend.id, role: "owner" },
    ]);
    expect((await api(owner, "post", `/${id}/leave`)).body.error.code).toBe(
      "NOT_ROOM_MEMBER",
    );

    await api(friend, "post", `/${id}/leave`);
    expect((await Room.findById(id))?.status).toBe("closed");
    expect((await join(owner, code)).body.error.code).toBe("ROOM_NOT_FOUND");
  });
});
