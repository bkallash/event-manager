import { z } from "zod";
import { listSchema } from "@/lib/schemas/list";

export const CATERING_RATES = { NONE: 0, BASIC: 3, STANDARD: 5, PREMIUM: 10 } as const;

export type CateringTier = keyof typeof CATERING_RATES;

const tiers = Object.keys(CATERING_RATES) as CateringTier[];

const decimal = (digits: number, places: number, message: string) =>
  z
    .string()
    .trim()
    .regex(new RegExp(`^\\d{1,${digits}}(\\.\\d{1,${places}})?$`), message);

const price = decimal(10, 2, "Enter 0 or more, up to 10 digits and 2 decimals");

export const budgetSchema = z.object({
  venueId: z.string("Choose a venue").min(1, "Choose a venue").max(50, "Choose a venue"),
  durationHours: decimal(3, 2, "Enter hours, with up to 2 decimals").refine(
    (value) => Number(value) > 0 && Number(value) <= 720,
    "Enter more than 0 and at most 720 hours",
  ),
  expectedAttendees: z
    .number("Enter the number of attendees")
    .int("Use a whole number")
    .min(1, "At least 1")
    .max(1_000_000, "At most 1000000"),
  cateringTier: z.enum(tiers, "Choose a catering tier"),
  discountRate: decimal(1, 4, "Enter 0 to 1, with up to 4 decimals").refine(
    (value) => Number(value) <= 1,
    "Enter 0 to 1",
  ),
  targetMargin: decimal(4, 4, "Enter 0 or more, up to 4 digits and 4 decimals").default("0.20"),
  ticketPrice: price.optional(),
});

export const estimateSchema = budgetSchema.extend({
  save: z.boolean().default(false),
  eventId: z.string().max(50).optional(),
});

export const quotationListSchema = listSchema(["createdAt", "totalCost", "projectedProfit"], {
  order: z.enum(["asc", "desc"]).default("desc"),
}).omit({ q: true });

export type QuotationListQuery = z.output<typeof quotationListSchema>;

const percent = z
  .string()
  .trim()
  .regex(/^\d{1,6}(\.\d{1,2})?$/, "Enter 0 or more, with up to 2 decimals");

function toFraction(value: string) {
  const [whole, part = ""] = value.split(".");
  const digits = (whole + part.padEnd(2, "0")).padStart(5, "0");
  return `${digits.slice(0, -4).replace(/^0+(?=\d)/, "")}.${digits.slice(-4)}`;
}

export const budgetFormSchema = budgetSchema.extend({
  discountRate: percent.refine((value) => Number(value) <= 100, "Enter 0 to 100").transform(toFraction),
  targetMargin: percent.refine((value) => Number(value) < 1_000_000, "Enter less than 1000000").transform(toFraction),
  ticketPrice: z
    .string()
    .trim()
    .transform((value) => value || undefined)
    .pipe(price.optional()),
});

export type BudgetInput = z.output<typeof budgetSchema>;
export type BudgetFormValues = z.input<typeof budgetFormSchema>;

export type BudgetResult = {
  venueCost: string;
  cateringCost: string;
  totalCost: string;
  recommendedPrice: string;
  ticketPrice: string;
  breakEvenCount: number | null;
  projectedProfit: string;
};
