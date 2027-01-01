import type { Actor } from "@/core/actor";
import { AppError } from "@/core/errors";
import type { IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { IEventRepo } from "@/core/interfaces/IEventRepo";
import type { IQuotationRepo } from "@/core/interfaces/IQuotationRepo";
import type { IVenueRepo } from "@/core/interfaces/IVenueRepo";
import type { BudgetInput, QuotationListQuery } from "@/lib/schemas/budget";
import { calculateBudget } from "@/services/calculateBudget";

const ownerScope = (actor: Actor) => (actor.role === "admin" ? undefined : actor.id);

export class BudgetService {
  constructor(
    private readonly venues: IVenueRepo,
    private readonly quotations: IQuotationRepo,
    private readonly events: IEventRepo,
    private readonly audit: IAuditRepo,
  ) {}

  eventOptions(actor: Actor) {
    return this.events.options(ownerScope(actor));
  }

  list(query: QuotationListQuery, actor: Actor) {
    return this.quotations.list(query, ownerScope(actor));
  }

  async findById(id: string, actor: Actor) {
    const quotation = await this.quotations.findById(id);
    const owner = ownerScope(actor);
    if (!quotation || (owner && quotation.organizerId !== owner)) {
      throw new AppError("NOT_FOUND", "Quotation not found");
    }
    return quotation;
  }

  async save(input: BudgetInput, eventId: string | undefined, actor: Actor) {
    const result = await this.estimate(input);
    if (eventId && !(await this.eventOptions(actor)).some(({ id }) => id === eventId)) {
      const message = "Choose one of your events";
      throw new AppError("VALIDATION", message, [{ path: "eventId", message }]);
    }
    const quotation = await this.quotations.create({ ...input, ...result, eventId, organizerId: actor.id });
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "CREATE",
      entityType: "quotation",
      entityId: quotation.id,
      metadata: { venue: quotation.venueName, event: quotation.eventTitle, totalCost: quotation.totalCost },
    });
    return quotation;
  }

  async estimate(input: BudgetInput) {
    const venue = await this.venues.findById(input.venueId);
    if (!venue) throw new AppError("NOT_FOUND", "Venue not found");
    if (input.expectedAttendees > venue.capacity) {
      throw new AppError("VALIDATION", "Invalid input", [
        { path: "expectedAttendees", message: `At most ${venue.capacity} at this venue` },
      ]);
    }
    return calculateBudget(input, venue.hourlyRate);
  }
}
