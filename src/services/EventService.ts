import type { Actor } from "@/core/actor";
import { AppError } from "@/core/errors";
import type { IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { IEventRepo } from "@/core/interfaces/IEventRepo";
import type { IVenueRepo } from "@/core/interfaces/IVenueRepo";
import type { EventInput } from "@/lib/schemas/event";

export class EventService {
  constructor(
    private readonly events: IEventRepo,
    private readonly venues: IVenueRepo,
    private readonly audit: IAuditRepo,
  ) {}

  async create(input: EventInput, actor: Actor) {
    await this.assertFitsVenue(input);
    const event = await this.events.create({ ...input, organizerId: actor.id });
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "CREATE",
      entityType: "event",
      entityId: event.id,
      metadata: { title: event.title, status: event.status, venueId: event.venueId },
    });
    return event;
  }

  private async assertFitsVenue({ venueId, capacity }: EventInput) {
    const venue = (await this.venues.options()).find((option) => option.id === venueId);
    const invalid = (path: string, message: string) =>
      new AppError("VALIDATION", "Invalid input", [{ path, message }]);
    if (!venue) throw invalid("venueId", "This venue no longer exists");
    if (capacity > venue.capacity) throw invalid("capacity", `This venue holds at most ${venue.capacity}`);
  }
}
