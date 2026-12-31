import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/budget/estimate/route";
import { prisma } from "@/lib/prisma";
import { createActor } from "./actors";
import { resetDatabases } from "./helpers";

beforeEach(resetDatabases);

afterAll(async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
});

const input = {
  durationHours: "4",
  expectedAttendees: 100,
  cateringTier: "STANDARD",
  discountRate: "0.10",
};

async function estimate(cookie: string, change: object = {}) {
  const { id } = await prisma.venue.create({
    data: { name: "Hall", location: "Campus", capacity: 100, hourlyRate: "50", lat: 0, lng: 0 },
  });
  const body = JSON.stringify({ venueId: id, ...input, ...change });
  return POST(new Request("http://localhost/api/budget/estimate", { method: "POST", headers: { cookie }, body }), undefined);
}

describe("POST /api/budget/estimate", () => {
  it.each([
    ["attendee", 403],
    [undefined, 401],
  ] as const)("refuses %s with %i", async (role, status) => {
    const cookie = role ? (await createActor(role)).cookie : "";

    expect((await estimate(cookie)).status).toBe(status);
  });

  it.each(["organizer", "admin"] as const)("calculates for %s with the venue's rate", async (role) => {
    const response = await estimate((await createActor(role)).cookie);

    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ totalCost: "630.00", breakEvenCount: 84 });
    expect(await prisma.budgetQuotation.count()).toBe(0);
  });

  it.each([
    { venueId: "" },
    { durationHours: "0" },
    { durationHours: "721" },
    { durationHours: "1.234" },
    { durationHours: 4 },
    { expectedAttendees: 0 },
    { expectedAttendees: 1.5 },
    { expectedAttendees: 101 },
    { cateringTier: "GOLD" },
    { discountRate: "1.01" },
    { targetMargin: "-0.1" },
    { ticketPrice: "1.005" },
  ])("returns 400 for %o", async (invalid) => {
    const response = await estimate((await createActor("organizer")).cookie, invalid);

    expect(response.status).toBe(400);
    expect((await response.json()).error.details[0].path).toBe(Object.keys(invalid)[0]);
  });

  it("returns 404 for an unknown venue", async () => {
    const response = await estimate((await createActor("organizer")).cookie, { venueId: "missing" });

    expect(response.status).toBe(404);
  });
});
