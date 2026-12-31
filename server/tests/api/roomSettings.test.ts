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

beforeAll(connectTestDb);
afterAll(disconnectTestDb);
beforeEach(clearTestDb);

type TestUser = Awaited<ReturnType<typeof createUser>>;

const api = (
  user: TestUser,
  method: "get" | "post" | "patch" | "delete",
  path: string,
) => {
  const agent = request(app);
  return agent[method](`/api/v1/rooms${path}`).set(
    "Authorization",
    `Bearer ${user.token}`,
  );
};

async function createRoom(joinPolicy: "open" | "approval" = "open") {
  const owner = await createUser(1);
  const friend = await createUser(2);
  const res = await api(owner, "post", "").send({
    name: "DSA Grind",
    joinPolicy,
  });
  const { id, code } = res.body.data.room as { id: string; code: string };
  await api(friend, "post", "/join").send({ code });
  return { owner, friend, id, code };
}

describe("update room", () => {
  it("lets the owner change name, visibility and timer", async () => {
    const { owner, id } = await createRoom();

    const res = await api(owner, "patch", `/${id}`).send({
      name: "React Night",
      visibility: "public",
      timer: { focusMin: 50, breakMin: 10 },
    });

    expect(res.status).toBe(200);
    expect(res.body.data.room).toMatchObject({
      name: "React Night",
      visibility: "public",
      settings: { focusMin: 50, breakMin: 10 },
    });
  });

  it("rejects members, empty bodies and short breaks", async () => {
    const { owner, friend, id } = await createRoom();

    const byMember = await api(friend, "patch", `/${id}`).send({
      name: "Mine",
    });
    expect(byMember.body.error.code).toBe("NOT_ROOM_OWNER");
    expect((await api(owner, "patch", `/${id}`).send({})).status).toBe(400);
    const shortBreak = await api(owner, "patch", `/${id}`).send({
      timer: { focusMin: 60, breakMin: 2 },
    });
    expect(shortBreak.status).toBe(400);
  });

  it("blocks a timer change while the timer is not idle", async () => {
    const { owner, id } = await createRoom();
    await Room.updateOne({ _id: id }, { "timer.status": "running" });

    const timer = await api(owner, "patch", `/${id}`).send({
      timer: { focusMin: 30, breakMin: 5 },
    });
    expect(timer.status).toBe(409);
    expect(timer.body.error.code).toBe("TIMER_BUSY");

    const name = await api(owner, "patch", `/${id}`).send({ name: "Still ok" });
    expect(name.status).toBe(200);
  });
});

describe("close room", () => {
  it("lets only the owner close and declines pending requests", async () => {
    const { owner, friend, id, code } = await createRoom("approval");

    expect((await api(friend, "delete", `/${id}`)).status).toBe(403);
    expect((await api(owner, "delete", `/${id}`)).status).toBe(204);

    expect((await api(owner, "get", `/${id}`)).status).toBe(404);
    expect((await api(friend, "post", "/join").send({ code })).status).toBe(
      404,
    );
    expect((await JoinRequest.findOne({ roomId: id }))?.status).toBe(
      "declined",
    );
  });

  it("declines requests when the last member leaves", async () => {
    const { owner, id } = await createRoom("approval");

    await api(owner, "post", `/${id}/leave`);

    expect((await JoinRequest.findOne({ roomId: id }))?.status).toBe(
      "declined",
    );
  });

  it("clears a pending request after a direct join", async () => {
    const { owner, friend, id, code } = await createRoom("approval");

    await api(owner, "patch", `/${id}`).send({ joinPolicy: "open" });
    const res = await api(friend, "post", "/join").send({ code });

    expect(res.status).toBe(200);
    expect((await JoinRequest.findOne({ roomId: id }))?.status).toBe(
      "cancelled",
    );
  });
});
