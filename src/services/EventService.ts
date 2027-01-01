import type { Actor } from "@/core/actor";
import { AppError } from "@/core/errors";
import type { IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { EventDetails, IEventRepo } from "@/core/interfaces/IEventRepo";
import type { IVenueRepo } from "@/core/interfaces/IVenueRepo";
import type { Forecast, IWeatherService } from "@/core/interfaces/IWeatherService";
import type { EventInput } from "@/lib/schemas/event";
import { idSchema } from "@/lib/schemas/registration";
import { closedReason } from "@/services/RegistrationService";

export class EventService {
  constructor(
    private readonly events: IEventRepo,
    private readonly venues: IVenueRepo,
    private readonly audit: IAuditRepo,
    private readonly weather: IWeatherService,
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

  async details(id: string, actor: Actor) {
    if (!idSchema.safeParse(id).success) return null;
    const event = await this.events.details(id, actor.id);
    if (!event) return null;
    const visible =
      actor.role === "admin" ||
      event.status === "PUBLISHED" ||
      (actor.role === "organizer" && event.organizerId === actor.id) ||
      (event.status === "CANCELLED" && event.registration !== null);
    return visible ? { ...event, closedReason: closedReason(event) } : null;
  }

  async forecast({ status, startAt, endAt, venue }: EventDetails): Promise<Forecast> {
    if (status === "CANCELLED" || endAt < new Date()) return { status: "past" };
    return this.weather.getForecast({ lat: venue.lat, lng: venue.lng, date: startAt });
  }

  private async assertFitsVenue({ venueId, capacity }: EventInput) {
    const venue = await this.venues.findById(venueId);
    const invalid = (path: string, message: string) =>
      new AppError("VALIDATION", "Invalid input", [{ path, message }]);
    if (!venue) throw invalid("venueId", "This venue no longer exists");
    if (capacity > venue.capacity) throw invalid("capacity", `This venue holds at most ${venue.capacity}`);
  }
}
