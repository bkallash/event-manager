import { z } from "zod";
import { roles } from "@/core/actor";
import { listSchema } from "@/lib/schemas/list";

export const userListSchema = listSchema(["name", "email", "role", "createdAt"], {
  role: z.enum(roles).optional(),
});

export type UserListQuery = z.output<typeof userListSchema>;

export const roleSchema = z.object({ role: z.enum(roles) });

export type RoleInput = z.output<typeof roleSchema>;
