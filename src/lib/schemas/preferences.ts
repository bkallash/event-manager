import { z } from "zod";
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from "@/lib/schemas/list";

export const preferencesSchema = z.object({
  theme: z.enum(["light", "dark"]),
  pageSize: z.literal(PAGE_SIZES),
  emailAlerts: z.boolean(),
});

export const preferencesChangesSchema = preferencesSchema
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, "Nothing to change");

export type Preferences = z.output<typeof preferencesSchema>;

export const defaultPreferences: Preferences = {
  theme: "light",
  pageSize: DEFAULT_PAGE_SIZE,
  emailAlerts: true,
};
