import { AppError } from "@/core/errors";
import type { IEventRepo, NewEvent } from "@/core/interfaces/IEventRepo";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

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

  options(organizerId?: string) {
    return prisma.event.findMany({
      where: { organizerId, status: { not: "CANCELLED" } },
      select: { id: true, title: true },
      orderBy: [{ title: "asc" }, { id: "asc" }],
    });
  }
}
