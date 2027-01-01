import type { EventRecord } from "@/core/interfaces/IEventRepo";

export type RegistrationStatus = "CONFIRMED" | "WAITLISTED" | "CANCELLED";

export type Registration = { id: string; userId: string; status: RegistrationStatus; queuedAt: Date };

export type LockedEvent = Pick<
  EventRecord,
  "id" | "title" | "status" | "startAt" | "capacity" | "organizerId"
>;

export type Seats = {
  event: LockedEvent;
  confirmed: number;
  waiting: number;
  find(userId: string): Promise<Registration | null>;
  enqueue(userId: string, status: "CONFIRMED" | "WAITLISTED"): Promise<Registration>;
};

export interface IRegistrationRepo {
  inEvent<Result>(eventId: string, work: (seats: Seats) => Promise<Result>): Promise<Result>;
}
