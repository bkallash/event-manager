import type { z } from "zod";
import { accountSchema } from "@/lib/schemas/signUp";

export const profileSchema = accountSchema.pick({ name: true });

export type ProfileInput = z.infer<typeof profileSchema>;
