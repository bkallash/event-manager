import mongoose from "mongoose";
import { connectMongo } from "@/lib/mongoose";
import { prisma } from "@/lib/prisma";

export async function resetDatabases() {
  await connectMongo();
  await Promise.all([
    prisma.$executeRaw`TRUNCATE "user", session, account, verification, venues, events, registrations, budget_quotations CASCADE`,
    ...Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})),
  ]);
}
