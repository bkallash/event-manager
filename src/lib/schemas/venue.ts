import { z } from "zod";
import { listSchema } from "@/lib/schemas/list";

export const venueListSchema = listSchema(["name", "location", "capacity", "hourlyRate"], {
  environment: z.enum(["indoor", "outdoor"]).optional(),
});

export type VenueListQuery = z.output<typeof venueListSchema>;
