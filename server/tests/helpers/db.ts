import mongoose from "mongoose";
import { RefreshToken } from "../../src/models/RefreshToken";
import { Room } from "../../src/models/Room";
import { User } from "../../src/models/User";

type MemoryServer = { getUri(): string; stop(): Promise<boolean> };
let memory: MemoryServer | undefined;

// MONGODB_TEST_URI set ho to wahi DB, warna mongodb-memory-server
export async function connectTestDb(): Promise<void> {
  let uri = process.env.MONGODB_TEST_URI;
  if (!uri) {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    memory = await MongoMemoryServer.create();
    uri = memory.getUri();
  }
  mongoose.set("sanitizeFilter", true); // production jaisa (config/db.ts)
  await mongoose.connect(uri);

  if (!/test/i.test(mongoose.connection.name)) {
    throw new Error(
      `Refusing to run tests on database "${mongoose.connection.name}" (name must contain "test")`,
    );
  }

  await User.createIndexes();
  await RefreshToken.collection.createIndex({ tokenHash: 1 }, { unique: true });
  try {
    await Room.createIndexes();
  } catch {
    // FerretDB jaise DB partial index support nahi karte
    await Room.collection.createIndex({ code: 1 }, { unique: true });
  }
}

export async function clearTestDb(): Promise<void> {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function disconnectTestDb(): Promise<void> {
  await mongoose.disconnect();
  await memory?.stop();
}
