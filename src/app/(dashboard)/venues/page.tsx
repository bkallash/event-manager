import type { Metadata } from "next";
import { venueService } from "@/core/container";
import { getPreferences } from "@/lib/getPreferences";
import { parsePageParams } from "@/lib/schemas/list";
import { venueListSchema } from "@/lib/schemas/venue";
import { VenueList } from "./VenueList";

export const metadata: Metadata = { title: "Venues" };

export default async function VenuesPage({ searchParams }: PageProps<"/venues">) {
  const { pageSize } = await getPreferences();
  const query = parsePageParams(venueListSchema, await searchParams, { pageSize });
  const result = await venueService.list(query);

  return <VenueList {...result} query={query} />;
}
