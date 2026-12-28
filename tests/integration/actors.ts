import { randomUUID } from "node:crypto";
import type { Actor, Role } from "@/core/actor";
import { auth } from "@/lib/auth";

export const password = "test-password";

export async function createActor(role: Role = "attendee"): Promise<{ actor: Actor; cookie: string }> {
  const email = `${randomUUID()}@example.com`;
  const { user } = await auth.api.createUser({ body: { email, password, name: role, role } });
  const { headers } = await auth.api.signInEmail({ body: { email, password }, returnHeaders: true });
  const cookie = headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  return { actor: { id: user.id, name: user.name, email, role }, cookie };
}
