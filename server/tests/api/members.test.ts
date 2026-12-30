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
import { clearTestDb, connectTestDb, disconnectTestDb } from "../helpers/db";
import { createUser } from "../helpers/users";

vi.mock("../../src/services/turnstile.service", () => ({
  verifyHumanToken: vi.fn().mockResolvedValue(true),
}));

beforeAll(connectTestDb);
afterAll(disconnectTestDb);
beforeEach(clearTestDb);

type TestUser = Awaited<ReturnType<typeof createUser>>;

const api = (
  user: TestUser,
  method: "get" | "post" | "delete",
  path: string,
) => {
  const agent = request(app);
  return agent[method](`/api/v1/rooms${path}`).set(
    "Authorization",
    `Bearer ${user.token}`,
  );
};

async function roomWithMember() {
  const owner = await createUser(1);
  const friend = await createUser(2);
  const created = await api(owner, "post", "").send({ name: "DSA Grind" });
  const { id, code } = created.body.data.room as { id: string; code: string };
  await api(friend, "post", "/join").send({ code });
  return { owner, friend, id, code };
}

describe("remove member", () => {
  it("removes, bans and changes the code", async () => {
    const { owner, friend, id, code } = await roomWithMember();

    const res = await api(owner, "delete", `/${id}/members/${friend.id}`);
    expect(res.status).toBe(204);
    expect((await api(friend, "get", `/${id}`)).status).toBe(403);

    const room = (await api(owner, "get", `/${id}`)).body.data.room;
    expect(room.code).not.toBe(code);
    expect((await api(friend, "post", "/join").send({ code })).status).toBe(
      404,
    );

    const again = await api(friend, "post", "/join").send({ code: room.code });
    expect(again.status).toBe(202);
  });

  it("allows only the owner and never the owner as target", async () => {
    const { owner, friend, id } = await roomWithMember();

    const byMember = await api(friend, "delete", `/${id}/members/${owner.id}`);
    expect(byMember.body.error.code).toBe("NOT_ROOM_OWNER");

    const self = await api(owner, "delete", `/${id}/members/${owner.id}`);
    expect(self.status).toBe(400);
  });

  it("returns 404 for someone who is not a member", async () => {
    const { owner, id } = await roomWithMember();
    const outsider = await createUser(3);

    const res = await api(owner, "delete", `/${id}/members/${outsider.id}`);
    expect(res.status).toBe(404);
  });
});

  it("lets only the owner regenerate the code", async () => {
    const { owner, friend, id, code } = await roomWithMember();
    const path = `/${id}/code/regenerate`;

    expect((await api(friend, "post", path)).status).toBe(403);
    const res = await api(owner, "post", path);
    expect(res.status).toBe(200);
    expect(res.body.data.code).not.toBe(code);
    expect((await api(friend, "get", `/${id}`)).status).toBe(200);
  });