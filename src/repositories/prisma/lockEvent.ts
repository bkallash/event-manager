import type { Prisma } from "@/generated/prisma/client";

export async function lockEvent(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM events WHERE id = ${id} FOR UPDATE`;
}
