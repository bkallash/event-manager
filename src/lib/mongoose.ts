import mongoose from "mongoose";
import { getEnv } from "@/lib/env";

const cache = globalThis as unknown as { mongo?: Promise<typeof mongoose> };

export function connectMongo() {
  cache.mongo ??= mongoose
    .connect(getEnv().MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
    .catch((error) => {
      cache.mongo = undefined;
      throw error;
    });
  return cache.mongo;
}
