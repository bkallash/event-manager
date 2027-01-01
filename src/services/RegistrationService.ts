import type { Actor } from "@/core/actor";
import { AppError } from "@/core/errors";
import type { AuditEntry, IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { EmailMessage, IEmailService } from "@/core/interfaces/IEmailService";
import type { IPreferencesRepo } from "@/core/interfaces/IPreferencesRepo";
import type { IRegistrationRepo, LockedEvent } from "@/core/interfaces/IRegistrationRepo";
import { registrationConfirmedEmail, waitlistedEmail } from "@/lib/emailTemplates";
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
      {
        actorId: actor.id,
        actorRole: actor.role,
        action: "CREATE",
        entityType: "registration",
        entityId: registration.id,
        metadata: { eventId, title: event.title, status: registration.status },
      },
      [{ userId: actor.id, message }],
    );
    return registration;
  }

  private async afterCommit(entry: AuditEntry, mail: Mail[]) {
    await this.audit.record(entry);
    try {
      const allowed = await this.preferences.alertsEnabled(mail.map(({ userId }) => userId));
      await this.email.send(mail.filter(({ userId }) => allowed.has(userId)).map(({ message }) => message));
    } catch (error) {
      log("error", "Registration email not sent", {
        entityId: entry.entityId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
