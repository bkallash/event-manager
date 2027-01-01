import type { IQuotationRepo, NewQuotation } from "@/core/interfaces/IQuotationRepo";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { QuotationListQuery } from "@/lib/schemas/budget";

const include = {
  venue: { select: { name: true } },
  event: { select: { title: true } },
  organizer: { select: { name: true } },
} satisfies Prisma.BudgetQuotationInclude;

function toQuotation({ venue, event, organizer, ...row }: Prisma.BudgetQuotationGetPayload<{ include: typeof include }>) {
  return {
    ...row,
    durationHours: row.durationHours.toFixed(2),
    discountRate: row.discountRate.toFixed(4),
    targetMargin: row.targetMargin.toFixed(4),
    ticketPrice: row.ticketPrice.toFixed(2),
    venueCost: row.venueCost.toFixed(2),
    cateringCost: row.cateringCost.toFixed(2),
    totalCost: row.totalCost.toFixed(2),
    recommendedPrice: row.recommendedPrice.toFixed(2),
    projectedProfit: row.projectedProfit.toFixed(2),
    venueName: venue.name,
    eventTitle: event?.title ?? null,
    organizerName: organizer.name,
  };
}

export class PrismaQuotationRepo implements IQuotationRepo {
  async create(data: NewQuotation) {
    return toQuotation(await prisma.budgetQuotation.create({ data, include }));
  }

  async list({ sort, order, page, pageSize }: QuotationListQuery, organizerId?: string) {
    const where = { organizerId };
    const [rows, total] = await Promise.all([
      prisma.budgetQuotation.findMany({
        where,
        include,
        orderBy: [{ [sort]: order }, { id: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.budgetQuotation.count({ where }),
    ]);
    return { items: rows.map(toQuotation), total };
  }

  async findById(id: string) {
    const row = await prisma.budgetQuotation.findUnique({ where: { id }, include });
    return row && toQuotation(row);
  }
}
