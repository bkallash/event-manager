import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/events/[id]/route";
import { POST } from "@/app/api/registrations/route";
import type { Role } from "@/core/actor";
import { prisma } from "@/lib/prisma";
import { AuditLog } from "@/repositories/mongo/AuditLog";
import { UserPreferences } from "@/repositories/mongo/UserPreferences";
import { createActor } from "./actors";
import { resetDatabases } from "./helpers";

const mail = vi.hoisted(() => ({ sendMail: vi.fn(), close: vi.fn() }));
vi.mock("nodemailer", () => ({ default: { createTransport: () => mail } }));

type User = Awaited<ReturnType<typeof createActor>>;

let organizer: User;
let venueId: string;

const createEvent = (changes: Record<string, unknown> = {}) =>
  prisma.event.create({
    data: {
      title: "Robotics night",
      description: "Build a robot",
      category: "Workshop",
      startAt: new Date("2099-05-01T07:00:00Z"),
      endAt: new Date("2099-05-01T09:00:00Z"),
      capacity: 1,
      status: "PUBLISHED",
      venueId,
      organizerId: organizer.actor.id,
      ...changes,
    },
  });

const createUsers = (count: number, role: Role = "attendee") =>
  Promise.all(Array.from({ length: count }, () => createActor(role)));

async function register(eventId: string, user: User) {
  const request = new Request("http://localhost/api/registrations", {
    method: "POST",
    headers: { cookie: user.cookie },
    body: JSON.stringify({ eventId }),
  });
  const response = await POST(request, {});
  return { status: response.status, ...(await response.json()) };
}

async function view(id: string, user: User) {
  const request = new Request(`http://localhost/api/events/${id}`, { headers: { cookie: user.cookie } });
  const response = await GET(request, { params: Promise.resolve({ id }) });
  return { status: response.status, ...(await response.json()) };
}

const count = (status: "CONFIRMED" | "WAITLISTED") => prisma.registration.count({ where: { status } });

beforeEach(async () => {
  await resetDatabases();
  mail.sendMail.mockReset();
  organizer = await createActor("organizer");
  const venue = await prisma.venue.create({
    data: { name: "Hall", location: "Campus", capacity: 100, hourlyRate: "50", lat: 31.5, lng: 34.4 },
  });
  venueId = venue.id;
});

afterAll(async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
});

describe("POST /api/registrations", () => {
  it("gives one confirmed and one waitlisted place for the last seat (TC-07)", { timeout: 60_000 }, async () => {
    const users = await createUsers(2);
    for (let round = 0; round < 20; round++) {
      await prisma.registration.deleteMany();
      await prisma.event.deleteMany();
      const { id } = await createEvent();

      const results = await Promise.all(users.map((user) => register(id, user)));

      expect(results.map((result) => result.status)).toEqual([201, 201]);
      expect(results.map((result) => result.data.status).sort()).toEqual(["CONFIRMED", "WAITLISTED"]);
    }
  });

  it("handles a burst of 30 with exact counts and positions", { timeout: 60_000 }, async () => {
    const users = await createUsers(30);
    const { id } = await createEvent({ capacity: 10 });

    const results = await Promise.all(users.map((user) => register(id, user)));

    expect(results.map((result) => result.status)).toEqual(Array(30).fill(201));
    expect(await count("CONFIRMED")).toBe(10);
    expect(await count("WAITLISTED")).toBe(20);
    const positions = results.flatMap((result) => result.data.position ?? []).sort((a, b) => a - b);
    expect(positions).toEqual(Array.from({ length: 20 }, (_, index) => index + 1));
    const rows = await prisma.registration.findMany();
    expect(new Set(rows.map((row) => row.queuedAt.getTime())).size).toBe(30);
    const seen = await Promise.all(users.map((user) => view(id, user)));
    seen.forEach((result, index) =>
      expect(result.data.registration.position).toBe(results[index].data.position),
    );
  });

  it("returns 409 for twice, draft, cancelled and started events", async () => {
    const user = await createActor();
    const open = await createEvent();
    await register(open.id, user);
    const draft = await createEvent({ status: "DRAFT", startAt: new Date("2099-06-01"), endAt: new Date("2099-06-02") });
    const cancelled = await createEvent({ status: "CANCELLED" });
    const started = await createEvent({ startAt: new Date("2020-01-01"), endAt: new Date("2020-01-02") });

    for (const { id } of [open, draft, cancelled, started]) {
      expect(await register(id, user)).toMatchObject({ status: 409, error: { code: "CONFLICT" } });
    }
    expect(await prisma.registration.count()).toBe(1);
  });

  it("rejects signed-out callers, bad input and unknown events", async () => {
    const user = await createActor();
    const { id } = await createEvent();

    expect((await register(id, { ...user, cookie: "" })).status).toBe(401);
    expect((await register("", user)).status).toBe(400);
    expect((await register("missing", user)).status).toBe(404);
  });

  it("lets organizers and admins register", async () => {
    const admin = await createActor("admin");
    const { id } = await createEvent({ capacity: 2 });

    expect((await register(id, organizer)).status).toBe(201);
    expect((await register(id, admin)).status).toBe(201);
  });

  it("puts a user who registers again at the back, and keeps a free seat for the queue", async () => {
    const [first, second, third] = await createUsers(3);
    const { id } = await createEvent();
    await register(id, first);
    await register(id, second);
    await register(id, third);
    const where = { eventId_userId: { eventId: id, userId: second.actor.id } };
    const old = await prisma.registration.update({ where, data: { status: "CANCELLED" } });

    const again = await register(id, second);

    expect(again.data).toMatchObject({ id: old.id, status: "WAITLISTED", position: 2 });
    await prisma.registration.updateMany({ where: { userId: first.actor.id }, data: { status: "CANCELLED" } });
    expect((await register(id, first)).data).toMatchObject({ status: "WAITLISTED", position: 3 });
    expect(await count("CONFIRMED")).toBe(0);
  });

  it("emails the result unless alerts are off, and audits it", async () => {
    const [on, off] = await createUsers(2);
    await UserPreferences.create({ userId: off.actor.id, emailAlerts: false });
    const { id } = await createEvent();

    const confirmed = await register(id, on);
    await register(id, off);

    expect(mail.sendMail).toHaveBeenCalledOnce();
    expect(mail.sendMail.mock.calls[0][0]).toMatchObject({
      to: on.actor.email,
      subject: "Registration confirmed: Robotics night",
    });
    expect(await AuditLog.find({ entityId: confirmed.data.id }).lean()).toMatchObject([
      { actorId: on.actor.id, action: "CREATE", entityType: "registration" },
    ]);
  });

  it("keeps the registration when sending fails", async () => {
    mail.sendMail.mockRejectedValue(new Error("SMTP down"));
    const user = await createActor();
    const { id } = await createEvent();

    expect((await register(id, user)).status).toBe(201);
    expect(await count("CONFIRMED")).toBe(1);
  });
});

describe("GET /api/events/[id]", () => {
  it("shows drafts and cancelled events only to those allowed", async () => {
    const [admin, other] = [await createActor("admin"), await createActor("organizer")];
    const [attendee, registrant] = await createUsers(2);
    const event = await createEvent();
    await register(event.id, registrant);
    const statusFor = async (user: User) => (await view(event.id, user)).status;
    const all = () => Promise.all([admin, organizer, other, attendee, registrant].map(statusFor));

    expect(await all()).toEqual([200, 200, 200, 200, 200]);
    await prisma.event.update({ where: { id: event.id }, data: { status: "DRAFT" } });
    expect(await all()).toEqual([200, 200, 404, 404, 404]);
    await prisma.event.update({ where: { id: event.id }, data: { status: "CANCELLED" } });
    expect(await all()).toEqual([200, 200, 404, 404, 200]);
    expect((await view("missing", admin)).status).toBe(404);
    expect((await view("a\0b", admin)).status).toBe(404);
  });

  it("includes the venue, counts, own registration and forecast state", async () => {
    const [first, second] = await createUsers(2);
    const { id } = await createEvent();
    await register(id, first);
    await register(id, second);

    expect((await view(id, second)).data).toMatchObject({
      venue: { name: "Hall", lat: 31.5 },
      organizerName: "organizer",
      confirmed: 1,
      waiting: 1,
      registration: { status: "WAITLISTED", position: 1 },
      forecast: { status: "tooEarly" },
      closedReason: null,
    });
  });
});
