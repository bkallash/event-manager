import { describe, expect, it } from "vitest";
import { budgetFormSchema, budgetSchema } from "@/lib/schemas/budget";
import { calculateBudget } from "@/services/calculateBudget";

const example = {
  durationHours: "4",
  expectedAttendees: 100,
  cateringTier: "STANDARD",
  discountRate: "0.10",
  targetMargin: "0.20",
} as const;

const calculate = (change: Partial<Parameters<typeof calculateBudget>[0]> = {}, rate = "50.00") =>
  calculateBudget({ ...example, ...change }, rate);

const free = { cateringTier: "NONE", discountRate: "0" } as const;

describe("budget calculation (TC-03)", () => {
  it("matches the worked example without a ticket price", () => {
    expect(calculate()).toEqual({
      venueCost: "200.00",
      cateringCost: "500.00",
      totalCost: "630.00",
      recommendedPrice: "7.56",
      ticketPrice: "7.56",
      breakEvenCount: 84,
      projectedProfit: "126.00",
    });
  });

  it("matches the worked example with a ticket price of 10", () => {
    expect(calculate({ ticketPrice: "10" })).toEqual({
      venueCost: "200.00",
      cateringCost: "500.00",
      totalCost: "630.00",
      recommendedPrice: "7.56",
      ticketPrice: "10.00",
      breakEvenCount: 63,
      projectedProfit: "370.00",
    });
  });

  it("needs no sales when the cost is zero", () => {
    expect(calculate(free, "0.00")).toMatchObject({
      totalCost: "0.00",
      recommendedPrice: "0.00",
      breakEvenCount: 0,
      projectedProfit: "0.00",
    });
    expect(calculate({ discountRate: "1", ticketPrice: "0" }).breakEvenCount).toBe(0);
  });

  it("has no break-even at a price of zero when there is a cost", () => {
    expect(calculate({ ticketPrice: "0" })).toMatchObject({
      breakEvenCount: null,
      projectedProfit: "-630.00",
    });
  });

  it("rounds the cost to the cent, half up, and derives the rest from it", () => {
    const result = calculate({ ...free, durationHours: "0.5", expectedAttendees: 1, targetMargin: "0" }, "0.01");

    expect(result).toMatchObject({
      venueCost: "0.01",
      totalCost: "0.01",
      recommendedPrice: "0.01",
      breakEvenCount: 1,
      projectedProfit: "0.00",
    });
    expect(calculate({ ...free, discountRate: "0.3333", durationHours: "1" }, "10.00").totalCost).toBe("6.67");
  });

  it("rounds the recommended price up, even by a fraction of a cent", () => {
    expect(calculate({ ...free, expectedAttendees: 3, targetMargin: "0", durationHours: "1" }, "1.00")).toMatchObject({
      recommendedPrice: "0.34",
      breakEvenCount: 3,
      projectedProfit: "0.02",
    });
  });

  it("does not drift like floating point", () => {
    expect(calculate({ ...free, durationHours: "3", targetMargin: "0", expectedAttendees: 3 }, "0.10")).toMatchObject({
      totalCost: "0.30",
      recommendedPrice: "0.10",
      breakEvenCount: 3,
    });
  });

  it.each([
    [{ durationHours: "720" }, "99999999.99", "durationHours"],
    [{ ...free, targetMargin: "9999", expectedAttendees: 1, durationHours: "1" }, "99999999.99", "targetMargin"],
    [{ ticketPrice: "9999999999.99" }, "50.00", "ticketPrice"],
    [{ ...free, durationHours: "720", ticketPrice: "0.01" }, "99999.99", "ticketPrice"],
  ] as const)("refuses results too large to store %#", (change, rate, path) => {
    expect(() => calculate(change, rate)).toThrow(expect.objectContaining({ details: [expect.objectContaining({ path })] }));
  });
});

describe("budget input", () => {
  const input = { ...example, venueId: "venue" };

  it("defaults the margin to 0.20", () => {
    expect(budgetSchema.parse({ ...input, targetMargin: undefined }).targetMargin).toBe("0.20");
  });

  it.each([
    ["0", "0.0000"],
    ["10", "0.1000"],
    ["0.07", "0.0007"],
    ["100", "1.0000"],
  ])("turns %s percent into exactly %s", (percent, fraction) => {
    const form = { ...input, discountRate: percent, targetMargin: percent, ticketPrice: "" };

    expect(budgetFormSchema.parse(form)).toMatchObject({ discountRate: fraction, targetMargin: fraction });
    expect(budgetFormSchema.parse(form).ticketPrice).toBeUndefined();
  });
});
