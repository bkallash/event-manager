import { z } from "zod";
import { listSchema } from "@/lib/schemas/list";

const filter = z.string().max(100).optional();

export const activityLogListSchema = listSchema(["time"], {
  action: filter,
  entityType: filter,
  order: z.enum(["asc", "desc"]).default("desc"),
}).omit({ q: true });

export type ActivityLogListQuery = z.output<typeof activityLogListSchema>;
