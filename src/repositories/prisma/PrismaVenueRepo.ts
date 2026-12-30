import type { IVenueRepo } from "@/core/interfaces/IVenueRepo";
import { prisma } from "@/lib/prisma";
import type { VenueListQuery } from "@/lib/schemas/venue";
import { containsText } from "@/repositories/prisma/containsText";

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
    return { items: rows.map((row) => ({ ...row, hourlyRate: row.hourlyRate.toFixed(2) })), total };
  }

  async options() {
    const rows = await prisma.venue.findMany({
      select: { id: true, name: true, capacity: true, hourlyRate: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
    return rows.map((row) => ({ ...row, hourlyRate: row.hourlyRate.toFixed(2) }));
  }
}
