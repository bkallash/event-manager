import type { Actor } from "@/core/actor";
import { AppError } from "@/core/errors";
import type { AuditEntry, IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { EmailMessage, IEmailService } from "@/core/interfaces/IEmailService";
import type { IPreferencesRepo } from "@/core/interfaces/IPreferencesRepo";
import type { IRegistrationRepo, LockedEvent, Registration, Seats } from "@/core/interfaces/IRegistrationRepo";
import { promotedEmail, registrationConfirmedEmail, waitlistedEmail } from "@/lib/emailTemplates";
import { log } from "@/lib/logger";

type Mail = { userId: string; message: EmailMessage };

export function closedReason({ status, startAt }: Pick<LockedEvent, "status" | "startAt">) {
  if (status === "DRAFT") return "This event is not published yet";
  if (status === "CANCELLED") return "This event was cancelled";
  if (startAt <= new Date()) return "This event has already started";
  return null;
}

export class RegistrationService {
  constructor(
    private readonly registrations: IRegistrationRepo,
    private readonly preferences: IPreferencesRepo,
    private readonly audit: IAuditRepo,
    private readonly email: IEmailService,
  ) {}

  async register(eventId: string, actor: Actor) {
    const { event, ...registration } = await this.registrations.inEvent(eventId, async (seats) => {
      const closed = closedReason(seats.event);
      if (closed) throw new AppError("CONFLICT", closed);
      const existing = await seats.find(actor.id);
      if (existing && existing.status !== "CANCELLED") {
        throw new AppError("CONFLICT", "You are already registered for this event");
      }
      const free = seats.confirmed < seats.event.capacity && seats.waiting === 0;
      const status = free ? ("CONFIRMED" as const) : ("WAITLISTED" as const);
      const { id } = await seats.enqueue(actor.id, status);
      return { event: seats.event, id, status, position: free ? null : seats.waiting + 1 };
    });

    const details = { to: actor.email, name: actor.name, eventTitle: event.title, startAt: event.startAt };
    const message =
      registration.position === null
        ? registrationConfirmedEmail(details)
        : waitlistedEmail({ ...details, position: registration.position });
    await this.afterCommit(
      [
        {
          actorId: actor.id,
          actorRole: actor.role,
          action: "CREATE",
          entityType: "registration",
          entityId: registration.id,
          metadata: { eventId, title: event.title, status: registration.status },
        },
      ],
      [{ userId: actor.id, message }],
    );
    return registration;
  }

  async cancel(id: string, actor: Actor) {
    const found = await this.registrations.findById(id);
    if (!found) throw new AppError("NOT_FOUND", "This registration does not exist");
    if (found.userId !== actor.id) {
      throw new AppError("FORBIDDEN", "You can only cancel your own registration");
    }
    const { entries, mail } = await this.registrations.inEvent(found.eventId, async (seats) => {
      const registration = await seats.find(found.userId);
      if (!registration) throw new AppError("NOT_FOUND", "This registration does not exist");
      if (registration.status === "CANCELLED") {
        throw new AppError("CONFLICT", "This registration is already cancelled");
      }
      if (seats.event.startAt <= new Date()) {
        throw new AppError("CONFLICT", "This event has already started, so you can no longer cancel");
      }
      return this.cancelSeat(seats, registration, actor);
    });
    await this.afterCommit(entries, mail);
    return { id, status: "CANCELLED" as const };
  }

  private async cancelSeat(seats: Seats, registration: Registration, actor: Actor) {
    const { id: eventId, title, startAt, capacity } = seats.event;
    const entry = (action: string, { id, userId }: Registration): AuditEntry => ({
      actorId: actor.id,
      actorRole: actor.role,
      action,
      entityType: "registration",
      entityId: id,
      metadata: { eventId, title, userId },
    });
    const entries = [entry("CANCEL", registration)];
    const mail: Mail[] = [];
    await seats.setStatus(registration.id, "CANCELLED");
    if (registration.status !== "CONFIRMED") return { entries, mail };

    seats.confirmed -= 1;
    if (closedReason(seats.event) || seats.confirmed >= capacity) return { entries, mail };
    const next = await seats.nextWaiting();
    if (!next) return { entries, mail };

    await seats.setStatus(next.id, "CONFIRMED");
    seats.confirmed += 1;
    entries.push(entry("PROMOTE", next));
    const { email: to, name } = next.user;
    mail.push({ userId: next.userId, message: promotedEmail({ to, name, eventTitle: title, startAt }) });
    return { entries, mail };
  }

  private async afterCommit(entries: AuditEntry[], mail: Mail[]) {
    for (const entry of entries) await this.audit.record(entry);
    try {
      const allowed = await this.preferences.alertsEnabled(mail.map(({ userId }) => userId));
      await this.email.send(mail.filter(({ userId }) => allowed.has(userId)).map(({ message }) => message));
    } catch (error) {
      log("error", "Registration email not sent", {
        entityId: entries[0].entityId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
