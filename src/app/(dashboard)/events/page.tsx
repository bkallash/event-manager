import type { Metadata } from "next";
import { eventService } from "@/core/container";
import { getPreferences } from "@/lib/getPreferences";
import { eventListSchema } from "@/lib/schemas/event";
import { parsePageParams } from "@/lib/schemas/list";
import { requireSession } from "@/lib/session";
import { EventList } from "./EventList";

export const metadata: Metadata = { title: "Events" };

export default async function EventsPage({ searchParams }: PageProps<"/events">) {
  const actor = await requireSession();
  const { pageSize } = await getPreferences();
  const query = parsePageParams(eventListSchema, await searchParams, { pageSize });
  const result = await eventService.list(query, actor);

  return <EventList {...result} query={query} role={actor.role} />;
}
