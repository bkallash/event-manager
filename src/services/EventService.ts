import type { Actor } from "@/core/actor";
import { AppError } from "@/core/errors";
import type { IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { EventDetails, EventRecord, IEventRepo } from "@/core/interfaces/IEventRepo";
import type { IVenueRepo } from "@/core/interfaces/IVenueRepo";
import type { Forecast, IWeatherService } from "@/core/interfaces/IWeatherService";
import { toGazaInput } from "@/lib/gazaTime";
import type { EventInput, EventListQuery } from "@/lib/schemas/event";
import { idSchema } from "@/lib/schemas/registration";
import { closedReason } from "@/services/RegistrationService";

const invalid = (path: string, message: string) =>
  new AppError("VALIDATION", "Invalid input", [{ path, message }]);

const canManage = ({ organizerId }: { organizerId: string }, actor: Actor) =>
  actor.role === "admin" || organizerId === actor.id;

const unlessSameMinute = (next: Date, current: Date) =>
  toGazaInput(next) === toGazaInput(current) ? current : next;

function assertNotCancelled({ status }: EventRecord) {
  if (status === "CANCELLED") throw new AppError("CONFLICT", "A cancelled event cannot be changed");
}

export class EventService {
  constructor(
    private readonly events: IEventRepo,
    private readonly venues: IVenueRepo,
    private readonly audit: IAuditRepo,
    private readonly weather: IWeatherService,
  ) {}

  async list(query: EventListQuery, actor: Actor) {
    const { items, total } = await this.events.list(query, actor);
    const now = new Date();
    return {
      items: items.map((event) => ({ ...event, past: event.endAt < now, canManage: canManage(event, actor) })),
      total,
    };
  }

  async findEditable(id: string, actor: Actor) {
    const event = await this.findManaged(id, actor);
    assertNotCancelled(event);
    return event;
  }

  async update(id: string, input: EventInput, actor: Actor) {
    await this.findManaged(id, actor);
    await this.assertFitsVenue(input);
    const { before, event } = await this.events.update(id, (current) => {
      assertNotCancelled(current);
      if (current.status === "PUBLISHED" && input.status === "DRAFT") {
        throw new AppError("CONFLICT", "A published event cannot go back to draft");
      }
      const startAt = unlessSameMinute(input.startAt, current.startAt);
      if (startAt !== current.startAt && startAt <= new Date()) {
        throw invalid("startAt", "The start must be in the future");
      }
      if (input.capacity < current.confirmed) {
        const message = `${current.confirmed} seats are already confirmed`;
        throw new AppError("CONFLICT", message, [{ path: "capacity", message }]);
      }
      return { ...input, startAt, endAt: unlessSameMinute(input.endAt, current.endAt) };
    });
    const changed = Object.keys(input).filter((key) => {
      const field = key as keyof EventInput;
      return String(before[field]) !== String(event[field]);
    });
    await this.record("UPDATE", event, actor, { changed });
    return event;
  }

  async cancel(id: string, actor: Actor) {
    await this.findManaged(id, actor);
    const { event } = await this.events.update(id, (current) => {
      assertNotCancelled(current);
      return { status: "CANCELLED" };
    });
    await this.record("CANCEL", event, actor);
    return event;
  }

  async delete(id: string, actor: Actor) {
    await this.findManaged(id, actor);
    await this.record("DELETE", await this.events.delete(id), actor);
  }

  async create(input: EventInput, actor: Actor) {
    await this.assertFitsVenue(input);
    const event = await this.events.create({ ...input, organizerId: actor.id });
    await this.record("CREATE", event, actor, { status: event.status, venueId: event.venueId });
    return event;
  }

  private async findManaged(id: string, actor: Actor) {
    const event = await this.events.findById(id);
    if (!event) throw new AppError("NOT_FOUND", "Event not found");
    if (!canManage(event, actor)) throw new AppError("FORBIDDEN", "You can only manage your own events");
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
    if (!visible) return null;
    const registered = event.registration !== null && event.registration.status !== "CANCELLED";
    const canCancel = registered && event.startAt > new Date();
    return { ...event, closedReason: closedReason(event), canCancel };
  }

  async forecast({ status, startAt, endAt, venue }: EventDetails): Promise<Forecast> {
    if (status === "CANCELLED" || endAt < new Date()) return { status: "past" };
    return this.weather.getForecast({ lat: venue.lat, lng: venue.lng, date: startAt });
  }

  private async assertFitsVenue({ venueId, capacity }: EventInput) {
    const venue = await this.venues.findById(venueId);
    if (!venue) throw invalid("venueId", "This venue no longer exists");
    if (capacity > venue.capacity) throw invalid("capacity", `This venue holds at most ${venue.capacity}`);
  }

  private record(action: string, event: EventRecord, actor: Actor, metadata?: Record<string, unknown>) {
    return this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action,
      entityType: "event",
      entityId: event.id,
      metadata: { title: event.title, ...metadata },
    });
  }
}
