import type { Actor } from "@/core/actor";
import { AppError } from "@/core/errors";
import type { EventChanges, EventRecord, IEventRepo, NewEvent } from "@/core/interfaces/IEventRepo";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { EventListQuery } from "@/lib/schemas/event";
import { containsText } from "@/repositories/prisma/containsText";
import { lockEvent } from "@/repositories/prisma/lockEvent";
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

async function retried<Result>(write: () => Promise<Result>) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await write();
    } catch (error) {
      if (!isWriteConflict(error) || attempt === DEADLOCK_ATTEMPTS) throw toAppError(error);
    }
  }
}

const notFound = () => new AppError("NOT_FOUND", "Event not found");

const visibleTo = ({ id, role }: Actor): Prisma.EventWhereInput => {
  if (role === "admin") return {};
  const published = { status: "PUBLISHED" as const };
  return role === "organizer" ? { OR: [published, { organizerId: id }] } : published;
};

const confirmedCount = { select: { registrations: { where: { status: "CONFIRMED" as const } } } };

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
  async list({ q, category, status, sort, order, page, pageSize }: EventListQuery, actor: Actor) {
    const where = { AND: [visibleTo(actor)], title: containsText(q), category, status };
    const [rows, total] = await Promise.all([
      prisma.event.findMany({
        where,
        include: { venue: { select: { name: true } }, _count: confirmedCount },
        omit: { description: true, venueId: true },
        orderBy: [{ [sort]: order }, { id: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.event.count({ where }),
    ]);
    const items = rows.map(({ venue, _count, ...event }) => ({
      ...event,
      venueName: venue.name,
      confirmed: _count.registrations,
    }));
    return { items, total };
  }

  findById(id: string) {
    return prisma.event.findUnique({ where: { id } });
  }

  create(event: NewEvent) {
    return retried(() => prisma.event.create({ data: event }));
  }

  update(id: string, change: (current: EventRecord & { confirmed: number }) => EventChanges) {
    return retried(() =>
      prisma.$transaction(async (tx) => {
        await lockEvent(tx, id);
        const row = await tx.event.findUnique({ where: { id }, include: { _count: confirmedCount } });
        if (!row) throw notFound();
        const { _count, ...before } = row;
        const data = change({ ...before, confirmed: _count.registrations });
        return { before, event: await tx.event.update({ where: { id }, data }) };
      }),
    );
  }

  async delete(id: string) {
    try {
      return await prisma.event.delete({ where: { id } });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError)) throw error;
      if (error.code === "P2025") throw notFound();
      if (error.code !== "P2003") throw error;
      throw new AppError("CONFLICT", "This event has registrations, so it cannot be deleted. Cancel it instead.");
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

  options(organizerId?: string) {
    return prisma.event.findMany({
      where: { organizerId, status: { not: "CANCELLED" } },
      select: { id: true, title: true },
      orderBy: [{ title: "asc" }, { id: "asc" }],
    });
  }
}
