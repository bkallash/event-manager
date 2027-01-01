import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { GET, POST } from "@/app/api/budget/estimate/route";
import { budgetService } from "@/core/container";
import { prisma } from "@/lib/prisma";
import { AuditLog } from "@/repositories/mongo/AuditLog";
import { createActor } from "./actors";
import { resetDatabases } from "./helpers";

beforeEach(resetDatabases);

afterAll(async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
});

const url = "http://localhost/api/budget/estimate";

const createVenue = () =>
  prisma.venue.create({
    data: { name: "Hall", location: "Campus", capacity: 100, hourlyRate: "50", lat: 0, lng: 0 },
  });

async function post(cookie: string, change: object = {}) {
  const venueId = (await prisma.venue.findFirst())?.id ?? (await createVenue()).id;
  const body = JSON.stringify({
    venueId,
    durationHours: "4",
    expectedAttendees: 100,
    cateringTier: "STANDARD",
    discountRate: "0.10",
    save: true,
    ...change,
  });
  return POST(new Request(url, { method: "POST", headers: { cookie }, body }), undefined);
}

const list = (cookie: string, query = "") => GET(new Request(`${url}?${query}`, { headers: { cookie } }), undefined);

async function createEvent(organizerId: string, status: "DRAFT" | "CANCELLED" = "DRAFT") {
  const venue = await createVenue();
  return prisma.event.create({
    data: {
      title: "Fair",
      description: "Fair",
      category: "Social",
      startAt: new Date("2030-01-01T10:00:00Z"),
      endAt: new Date("2030-01-01T12:00:00Z"),
      capacity: 10,
      status,
      venueId: venue.id,
      organizerId,
    },
  });
}

describe("saved quotations", () => {
  it.each([
    ["attendee", 403],
    [undefined, 401],
  ] as const)("refuses %s with %i", async (role, status) => {
    const cookie = role ? (await createActor(role)).cookie : "";

    expect((await post(cookie)).status).toBe(status);
    expect((await list(cookie)).status).toBe(status);
    expect(await prisma.budgetQuotation.count()).toBe(0);
  });

  it("recalculates on the server, ignores results from the browser, and audits the save", async () => {
    const { actor, cookie } = await createActor("organizer");

    const response = await post(cookie, { totalCost: "1.00", venueCost: "1.00", organizerId: "someone" });
    const { data } = await response.json();

    expect(response.status).toBe(201);
    expect(await prisma.budgetQuotation.findUniqueOrThrow({ where: { id: data.id } })).toMatchObject({
      organizerId: actor.id,
      eventId: null,
    });
    expect(data).toMatchObject({
      durationHours: "4.00",
      discountRate: "0.1000",
      targetMargin: "0.2000",
      venueCost: "200.00",
      totalCost: "630.00",
      ticketPrice: "7.56",
      breakEvenCount: 84,
    });
    expect(await AuditLog.find().lean()).toMatchObject([
      { actorId: actor.id, action: "CREATE", entityType: "quotation", entityId: data.id, metadata: { totalCost: "630.00" } },
    ]);
  });

  it("keeps the original figures after the venue's rate changes", async () => {
    const { actor, cookie } = await createActor("organizer");
    const { data } = await (await post(cookie, { ticketPrice: "0" })).json();

    await prisma.venue.updateMany({ data: { hourlyRate: "999" } });

    expect(await budgetService.findById(data.id, actor)).toMatchObject({
      venueCost: "200.00",
      totalCost: "630.00",
      ticketPrice: "0.00",
      breakEvenCount: null,
    });
  });

  it("shows organizers their own quotations and admins all of them", async () => {
    const first = await createActor("organizer");
    const second = await createActor("organizer");
    const admin = await createActor("admin");
    const { data } = await (await post(first.cookie)).json();
    await post(second.cookie, { durationHours: "8" });

    const own = await (await list(first.cookie)).json();
    const all = await (await list(admin.cookie, "sort=totalCost&order=asc")).json();

    expect(own.data).toMatchObject([{ id: data.id }]);
    expect(own.meta.total).toBe(1);
    expect(all.data.map(({ totalCost }: { totalCost: string }) => totalCost)).toEqual(["630.00", "810.00"]);
    await expect(budgetService.findById(data.id, second.actor)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await budgetService.findById(data.id, admin.actor)).toMatchObject({ organizerName: "organizer" });
  });

  it("links only the actor's own event, or any event for an admin", async () => {
    const owner = await createActor("organizer");
    const other = await createActor("organizer");
    const admin = await createActor("admin");
    const event = await createEvent(owner.actor.id);
    const cancelled = await createEvent(other.actor.id, "CANCELLED");

    for (const eventId of [event.id, cancelled.id, "missing"]) {
      const response = await post(other.cookie, { eventId });
      expect(response.status).toBe(400);
      expect((await response.json()).error.details).toEqual([{ path: "eventId", message: "Choose one of your events" }]);
    }
    expect(await prisma.budgetQuotation.count()).toBe(0);
    for (const cookie of [owner.cookie, admin.cookie]) {
      const response = await post(cookie, { eventId: event.id });
      expect((await response.json()).data).toMatchObject({ eventId: event.id, eventTitle: "Fair" });
    }
    expect(await budgetService.eventOptions(other.actor)).toEqual([]);
  });
});
