import { z } from "zod";

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name")
    .max(100, "Use at most 100 characters")
    .refine((value) => !value.includes("\0"), "Enter a valid name"),
});

export type ProfileInput = z.infer<typeof profileSchema>;
