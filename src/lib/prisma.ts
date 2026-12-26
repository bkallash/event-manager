import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getEnv } from "@/lib/env";

const cache = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = (cache.prisma ??= new PrismaClient({
  adapter: new PrismaPg({ connectionString: getEnv().DATABASE_URL }),
}));
