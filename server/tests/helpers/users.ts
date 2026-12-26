import request from "supertest";
import { app } from "../../src/app";
import { User } from "../../src/models/User";
import { signupBody } from "./auth";

export async function createUser(n: number) {
  const res = await request(app)
    .post("/api/v1/auth/signup")
    .send(signupBody({ username: `user_${n}`, email: `user${n}@college.edu` }));
  const id = res.body.data.user.id as string;
  await User.updateOne({ _id: id }, { "onboarding.step": "done" });
  return { id, token: res.body.data.accessToken as string };
}
