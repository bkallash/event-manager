import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { type Actor, type Role, roles } from "@/core/actor";
import { AppError } from "@/core/errors";
import { auth } from "@/lib/auth";

export type Access = "public" | "signedIn" | readonly Role[];

export async function getActor(requestHeaders: Headers): Promise<Actor | undefined> {
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) return undefined;
  const { id, name, email, role } = session.user;
  return { id, name, email, role: role as Role };
}

export const getCurrentActor = cache(async () => getActor(await headers()));

function isAllowed(actor: Actor, access: Exclude<Access, "public">) {
  return access === "signedIn" || access.includes(actor.role);
}

export function assertAccess(actor: Actor | undefined, access: Exclude<Access, "public">) {
  if (!actor) throw new AppError("UNAUTHORIZED", "Sign in to continue");
  if (!isAllowed(actor, access)) throw new AppError("FORBIDDEN", "You are not allowed to do this");
}

export async function requireRole(...allowed: Role[]) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  if (!isAllowed(actor, allowed)) redirect("/dashboard");
  return actor;
}

export function requireSession() {
  return requireRole(...roles);
}
