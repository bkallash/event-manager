import { z } from "zod";
import { listSchema } from "@/lib/schemas/list";

export const venueListSchema = listSchema(["name", "location", "capacity", "hourlyRate"], {
  environment: z.enum(["indoor", "outdoor"]).optional(),
});

export type VenueListQuery = z.output<typeof venueListSchema>;

const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1, "Required")
    .max(max, `At most ${max} characters`)
    .refine((value) => !value.includes("\0"), "Contains an invalid character");

const number = () => z.number({ error: "Enter a number" });

const coordinate = (limit: number) =>
  number().min(-limit, `At least -${limit}`).max(limit, `At most ${limit}`);

export const venueSchema = z.object({
  name: text(100),
  location: text(200),
  capacity: number().int("Whole numbers only").min(1, "At least 1").max(1_000_000, "At most 1000000"),
  hourlyRate: z
    .string()
    .trim()
    .regex(/^\d{1,8}(\.\d{1,2})?$/, "Enter 0 or more, up to 8 digits and 2 decimals"),
  lat: coordinate(90),
  lng: coordinate(180),
  isOutdoor: z.boolean(),
});

export type VenueInput = z.output<typeof venueSchema>;
