import { z } from "zod";
import { fromGazaInput } from "@/lib/gazaTime";
import { listSchema } from "@/lib/schemas/list";

export const EVENT_CATEGORIES = ["Seminar", "Workshop", "Social", "Sports", "Cultural", "Other"] as const;

export const EVENT_STATUSES = ["DRAFT", "PUBLISHED", "CANCELLED"] as const;

export const eventListSchema = listSchema(["startAt", "capacity"], {
  category: z.enum(EVENT_CATEGORIES).optional(),
  status: z.enum(EVENT_STATUSES).optional(),
});

export type EventListQuery = z.output<typeof eventListSchema>;

const text = (max: number, required: string) =>
  z
    .string()
    .trim()
    .min(1, required)
    .max(max, `Use at most ${max} characters`)
    .refine((value) => !value.includes("\0"), "Remove unsupported characters");

const future = (time: z.ZodType<Date, string>) =>
  time.refine((value) => value > new Date(), "The start must be in the future");

function schemaWith(start: z.ZodType<Date, string>, end: z.ZodType<Date, string>) {
  return z
    .object({
      title: text(120, "Enter a title"),
      description: text(5000, "Enter a description"),
      category: z.enum(EVENT_CATEGORIES, "Choose a category"),
      venueId: text(50, "Choose a venue"),
      startAt: start,
      endAt: end,
      capacity: z
        .number("Enter the capacity")
        .int("Use a whole number")
        .min(1, "Capacity must be at least 1")
        .max(1_000_000, "Capacity is too large"),
      status: z.enum(["DRAFT", "PUBLISHED"]),
    })
    .refine((event) => event.endAt > event.startAt, {
      path: ["endAt"],
      message: "The end must be after the start",
    });
}

const apiTime = z.iso
  .datetime({ offset: true, error: "Enter a date and time" })
  .transform((value) => new Date(value));

const formTime = z.string().transform((value, context) => {
  const instant = fromGazaInput(value);
  if (instant) return instant;
  context.addIssue(value ? "This time is skipped by the clock change in Gaza" : "Enter a date and time");
  return z.NEVER;
});

export const eventSchema = schemaWith(future(apiTime), apiTime);
export const eventEditSchema = schemaWith(apiTime, apiTime);
export const eventFormSchema = schemaWith(future(formTime), formTime);
export const eventEditFormSchema = schemaWith(formTime, formTime);

export type EventInput = z.output<typeof eventSchema>;
export type EventFormValues = z.input<typeof eventFormSchema>;
