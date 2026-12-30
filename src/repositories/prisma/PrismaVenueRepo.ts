import { AppError } from "@/core/errors";
import type { IVenueRepo } from "@/core/interfaces/IVenueRepo";
import { Prisma, type Venue as Row } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { VenueInput, VenueListQuery } from "@/lib/schemas/venue";
import { containsText } from "@/repositories/prisma/containsText";

const toVenue = (row: Row) => ({ ...row, hourlyRate: row.hourlyRate.toFixed(2) });

function toAppError(error: unknown) {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return error;
  if (error.code === "P2025") return new AppError("NOT_FOUND", "Venue not found");
  if (error.code === "P2003") {
    return new AppError("CONFLICT", "This venue has events or saved quotations, so it cannot be deleted");
  }
  return error;
}

async function write(query: Promise<Row>) {
  try {
    return toVenue(await query);
  } catch (error) {
    throw toAppError(error);
  }
}

export class PrismaVenueRepo implements IVenueRepo {
  async list({ q, environment, sort, order, page, pageSize }: VenueListQuery) {
    const where = {
      name: containsText(q),
      isOutdoor: environment && environment === "outdoor",
    };
    const [rows, total] = await Promise.all([
      prisma.venue.findMany({
        where,
        orderBy: [{ [sort]: order }, { id: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.venue.count({ where }),
    ]);
    return { items: rows.map(toVenue), total };
  }

  async findById(id: string) {
    const row = await prisma.venue.findUnique({ where: { id } });
    return row && toVenue(row);
  }

  async hasUpcomingEventOver(venueId: string, capacity: number) {
    const count = await prisma.event.count({
      where: { venueId, capacity: { gt: capacity }, status: { not: "CANCELLED" }, endAt: { gt: new Date() } },
    });
    return count > 0;
  }

  create(data: VenueInput) {
    return write(prisma.venue.create({ data }));
  }

  update(id: string, data: VenueInput) {
    return write(prisma.venue.update({ where: { id }, data }));
  }

  delete(id: string) {
    return write(prisma.venue.delete({ where: { id } }));
  }

  async options() {
    const rows = await prisma.venue.findMany({
      select: { id: true, name: true, capacity: true, hourlyRate: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
    return rows.map((row) => ({ ...row, hourlyRate: row.hourlyRate.toFixed(2) }));
  }
}
