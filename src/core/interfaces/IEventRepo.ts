import type { EventInput } from "@/lib/schemas/event";

export type NewEvent = EventInput & { organizerId: string };

export type EventRecord = Omit<NewEvent, "status"> & {
  id: string;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED";
};

export type EventOption = Pick<EventRecord, "id" | "title">;

export interface IEventRepo {
  create(event: NewEvent): Promise<EventRecord>;
  options(organizerId?: string): Promise<EventOption[]>;
}
