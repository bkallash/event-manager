import type { RegistrationStatus } from "@/core/interfaces/IRegistrationRepo";
import type { EventInput } from "@/lib/schemas/event";

export type NewEvent = EventInput & { organizerId: string };

export type EventRecord = Omit<NewEvent, "status"> & {
  id: string;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED";
};

export type EventDetails = EventRecord & {
  venue: { name: string; location: string; lat: number; lng: number };
  organizerName: string;
  confirmed: number;
  waiting: number;
  registration: { status: RegistrationStatus; position: number | null } | null;
};

export interface IEventRepo {
  create(event: NewEvent): Promise<EventRecord>;
  details(id: string, userId: string): Promise<EventDetails | null>;
}
