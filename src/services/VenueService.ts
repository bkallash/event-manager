import type { Actor } from "@/core/actor";
import { AppError } from "@/core/errors";
import type { IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { IVenueRepo, Venue } from "@/core/interfaces/IVenueRepo";
import type { VenueInput, VenueListQuery } from "@/lib/schemas/venue";

export class VenueService {
  constructor(
    private readonly venues: IVenueRepo,
    private readonly audit: IAuditRepo,
  ) {}

  list(query: VenueListQuery) {
    return this.venues.list(query);
  }

  options() {
    return this.venues.options();
  }

  async create(input: VenueInput, actor: Actor) {
    const venue = await this.venues.create(input);
    await this.record("CREATE", venue, actor);
    return venue;
  }

  async update(id: string, input: VenueInput, actor: Actor) {
    const before = await this.venues.findById(id);
    if (!before) throw new AppError("NOT_FOUND", "Venue not found");
    if (input.capacity < before.capacity && (await this.venues.hasUpcomingEventOver(id, input.capacity))) {
      throw new AppError("CONFLICT", "An upcoming event at this venue has a larger capacity");
    }
    const venue = await this.venues.update(id, input);
    const changed = Object.keys(input).filter((key) => before[key as keyof Venue] !== venue[key as keyof Venue]);
    await this.record("UPDATE", venue, actor, { changed });
    return venue;
  }

  async delete(id: string, actor: Actor) {
    await this.record("DELETE", await this.venues.delete(id), actor);
  }

  private record(action: string, venue: Venue, actor: Actor, metadata?: Record<string, unknown>) {
    return this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action,
      entityType: "venue",
      entityId: venue.id,
      metadata: { name: venue.name, ...metadata },
    });
  }
}
