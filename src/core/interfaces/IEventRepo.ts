import type { Actor } from "@/core/actor";
import type { EventInput, EventListQuery } from "@/lib/schemas/event";
import type { ListResult } from "@/lib/schemas/list";

export type NewEvent = EventInput & { organizerId: string };

export type EventRecord = Omit<NewEvent, "status"> & {
  id: string;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED";
};

export type EventSummary = Pick<
  EventRecord,
  "id" | "title" | "category" | "startAt" | "endAt" | "capacity" | "status" | "organizerId"
> & { venueName: string; confirmed: number };

export type EventChanges = Partial<Omit<EventRecord, "id" | "organizerId">>;

export interface IEventRepo {
  list(query: EventListQuery, actor: Actor): Promise<ListResult<EventSummary>>;
  findById(id: string): Promise<EventRecord | null>;
  create(event: NewEvent): Promise<EventRecord>;
  update(
    id: string,
    change: (current: EventRecord & { confirmed: number }) => EventChanges,
  ): Promise<{ before: EventRecord; event: EventRecord }>;
  delete(id: string): Promise<EventRecord>;
}
