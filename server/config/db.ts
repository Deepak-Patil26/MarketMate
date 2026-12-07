import fs from 'fs';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.ts';

let memoryServer: MongoMemoryServer | null = null;
let isConnected = false;
let connectPromise: Promise<typeof mongoose> | null = null;

function resolveEmbeddedDbPath(): string {
  const localPath = path.resolve(process.cwd(), '.data', 'mongodb');
  try {
    fs.mkdirSync(localPath, { recursive: true });
    fs.accessSync(localPath, fs.constants.W_OK);
    return localPath;
  } catch {
    const tmpPath = path.join(os.tmpdir(), 'marketmate-mongodb');
    fs.mkdirSync(tmpPath, { recursive: true });
    return tmpPath;
  }
}

export async function connectDatabase(): Promise<typeof mongoose> {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (connectPromise) {
    return connectPromise;
  }

  connectPromise = (async () => {
    let uri = env.mongodbUri;

    if (!uri) {
      const isTestEnv = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);
      if (!isTestEnv) {
        const dbPath = resolveEmbeddedDbPath();
        memoryServer = await MongoMemoryServer.create({
          instance: {
            dbPath,
            storageEngine: 'wiredTiger',
          },
        });
      } else {
        memoryServer = await MongoMemoryServer.create();
      }
      uri = memoryServer.getUri('marketmate');
    }

    mongoose.set('strictQuery', true);
    await mongoose.connect(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });

    isConnected = true;
    return mongoose;
  })().catch((err) => {
    connectPromise = null;
    throw err;
  });

  return connectPromise;
}

export async function ensureDatabaseConnected(): Promise<void> {
  if (isConnected && mongoose.connection.readyState === 1) {
    return;
  }
  await connectDatabase();
}

export async function disconnectDatabase(): Promise<void> {
  connectPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  isConnected = false;
}

export function isExternalDatabaseConfigured(): boolean {
  return Boolean(env.mongodbUri);
}

export function getDatabaseStatus(): string {
  const states: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}
