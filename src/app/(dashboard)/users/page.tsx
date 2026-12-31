import type { Metadata } from "next";
import { userService } from "@/core/container";
import { getPreferences } from "@/lib/getPreferences";
import { parsePageParams } from "@/lib/schemas/list";
import { userListSchema } from "@/lib/schemas/user";
import { requireRole } from "@/lib/session";
import { UserList } from "./UserList";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: PageProps<"/users">) {
  const actor = await requireRole("admin");
  const { pageSize } = await getPreferences();
  const query = parsePageParams(userListSchema, await searchParams, { pageSize });
  const result = await userService.list(query);

  return <UserList {...result} query={query} actorId={actor.id} />;
}
