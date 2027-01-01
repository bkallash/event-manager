import { z } from "zod";

export const idSchema = z
  .string()
  .min(1)
  .max(50)
  .refine((value) => !value.includes("\0"), "Remove unsupported characters");

export const registrationSchema = z.object({ eventId: idSchema });

export const registrationChangeSchema = z.object({ status: z.literal("CANCELLED") });
