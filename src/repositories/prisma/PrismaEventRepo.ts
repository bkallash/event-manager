import { AppError } from "@/core/errors";
import type { IEventRepo, NewEvent } from "@/core/interfaces/IEventRepo";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { seatCounts } from "@/repositories/prisma/PrismaRegistrationRepo";

const DEADLOCK_ATTEMPTS = 5;

function toAppError(error: unknown) {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return error;
  const { cause } = (error.meta?.driverAdapterError ?? {}) as { cause?: { originalCode?: string } };
  if (cause?.originalCode !== "23P01") return error;
  const message = "This venue is already booked at that time";
  return new AppError("CONFLICT", message, [{ path: "venueId", message }]);
}

const isWriteConflict = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034";

async function ownRegistration(eventId: string, userId: string) {
  const found = await prisma.registration.findUnique({ where: { eventId_userId: { eventId, userId } } });
  if (!found) return null;
  const { id, status, queuedAt } = found;
  if (status !== "WAITLISTED") return { status, position: null };
  const position = await prisma.registration.count({
    where: { eventId, status, OR: [{ queuedAt: { lt: queuedAt } }, { queuedAt, id: { lte: id } }] },
  });
  return { status, position };
}

export class PrismaEventRepo implements IEventRepo {
  async create(event: NewEvent) {
    for (let attempt = 1; ; attempt++) {
      try {
        return await prisma.event.create({ data: event });
      } catch (error) {
        if (!isWriteConflict(error) || attempt === DEADLOCK_ATTEMPTS) throw toAppError(error);
      }
    }
  }

  async details(id: string, userId: string) {
    const found = await prisma.event.findUnique({
      where: { id },
      include: {
        venue: { select: { name: true, location: true, lat: true, lng: true } },
        organizer: { select: { name: true } },
      },
    });
    if (!found) return null;
    const { organizer, ...event } = found;
    return {
      ...event,
      organizerName: organizer.name,
      ...(await seatCounts(prisma, id)),
      registration: await ownRegistration(id, userId),
    };
  }
}
