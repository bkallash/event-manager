import { Decimal } from "@prisma/client/runtime/client";
import { AppError } from "@/core/errors";
import { type BudgetInput, type BudgetResult, CATERING_RATES } from "@/lib/schemas/budget";

const MAX_MONEY = new Decimal("9999999999.99");
const MAX_COUNT = 2_147_483_647;

const toCents = (value: Decimal, rounding: Decimal.Rounding = Decimal.ROUND_HALF_UP) =>
  value.toDecimalPlaces(2, rounding);

function invalid(path: keyof BudgetInput, message: string) {
  return new AppError("VALIDATION", "Invalid input", [{ path, message }]);
}

function assertFits(value: Decimal, path: keyof BudgetInput) {
  if (value.abs().gt(MAX_MONEY)) throw invalid(path, "The result is too large, use a smaller value");
}

export function calculateBudget(input: Omit<BudgetInput, "venueId">, hourlyRate: string): BudgetResult {
  const attendees = input.expectedAttendees;
  const venueCost = toCents(new Decimal(hourlyRate).times(input.durationHours));
  const cateringCost = new Decimal(CATERING_RATES[input.cateringTier]).times(attendees);
  const totalCost = toCents(venueCost.plus(cateringCost).times(new Decimal(1).minus(input.discountRate)));
  assertFits(venueCost, "durationHours");
  assertFits(totalCost, "durationHours");

  const recommendedPrice = toCents(
    totalCost.times(new Decimal(1).plus(input.targetMargin)).dividedBy(attendees),
    Decimal.ROUND_UP,
  );
  assertFits(recommendedPrice, "targetMargin");

  const ticketPrice = input.ticketPrice === undefined ? recommendedPrice : new Decimal(input.ticketPrice);
  const projectedProfit = ticketPrice.times(attendees).minus(totalCost);
  assertFits(projectedProfit, input.ticketPrice === undefined ? "targetMargin" : "ticketPrice");

  let breakEvenCount: number | null = 0;
  if (!totalCost.isZero()) {
    breakEvenCount = ticketPrice.isZero() ? null : totalCost.dividedBy(ticketPrice).ceil().toNumber();
  }
  if (breakEvenCount !== null && breakEvenCount > MAX_COUNT) {
    throw invalid("ticketPrice", "This price is too low to count the break-even");
  }

  return {
    venueCost: venueCost.toFixed(2),
    cateringCost: cateringCost.toFixed(2),
    totalCost: totalCost.toFixed(2),
    recommendedPrice: recommendedPrice.toFixed(2),
    ticketPrice: ticketPrice.toFixed(2),
    breakEvenCount,
    projectedProfit: projectedProfit.toFixed(2),
  };
}
