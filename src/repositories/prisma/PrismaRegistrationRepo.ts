import { AppError } from "@/core/errors";
import type { IRegistrationRepo, Seats } from "@/core/interfaces/IRegistrationRepo";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { lockEvent } from "@/repositories/prisma/lockEvent";

const QUEUE_TIMEOUT_MS = 10_000;

export async function seatCounts(db: Prisma.TransactionClient, eventId: string) {
  const groups = await db.registration.groupBy({ by: ["status"], where: { eventId }, _count: true });
  const count = (status: string) => groups.find((group) => group.status === status)?._count ?? 0;
  return { confirmed: count("CONFIRMED"), waiting: count("WAITLISTED") };
}

async function nextQueueTime(tx: Prisma.TransactionClient, eventId: string) {
  const [{ at }] = await tx.$queryRaw<[{ at: Date }]>`
    SELECT greatest(clock_timestamp(), max("queuedAt") + interval '1 millisecond') AS at
    FROM registrations WHERE "eventId" = ${eventId}`;
  return at;
}

export class PrismaRegistrationRepo implements IRegistrationRepo {
  findById(id: string) {
    return prisma.registration.findUnique({ where: { id }, select: { eventId: true, userId: true } });
  }

  inEvent<Result>(eventId: string, work: (seats: Seats) => Promise<Result>) {
    return prisma.$transaction(
      async (tx) => {
        await lockEvent(tx, eventId);
        const event = await tx.event.findUnique({
          where: { id: eventId },
          select: { id: true, title: true, status: true, startAt: true, capacity: true, organizerId: true },
        });
        if (!event) throw new AppError("NOT_FOUND", "This event does not exist");
        return work({
          event,
          ...(await seatCounts(tx, eventId)),
          find: (userId) => tx.registration.findUnique({ where: { eventId_userId: { eventId, userId } } }),
          enqueue: async (userId, status) => {
            const queued = { status, queuedAt: await nextQueueTime(tx, eventId) };
            return tx.registration.upsert({
              where: { eventId_userId: { eventId, userId } },
              create: { eventId, userId, ...queued },
              update: queued,
            });
          },
          setStatus: async (id, status) => {
            await tx.registration.update({ where: { id }, data: { status } });
          },
          nextWaiting: () =>
            tx.registration.findFirst({
              where: { eventId, status: "WAITLISTED" },
              orderBy: [{ queuedAt: "asc" }, { id: "asc" }],
              include: { user: { select: { name: true, email: true } } },
            }),
        });
      },
      { maxWait: QUEUE_TIMEOUT_MS, timeout: QUEUE_TIMEOUT_MS },
    );
  }
}
