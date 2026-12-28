import type { Metadata } from "next";
import { venueService } from "@/core/container";
import { parsePageParams } from "@/lib/schemas/list";
import { venueListSchema } from "@/lib/schemas/venue";
import { VenueList } from "./VenueList";

export const metadata: Metadata = { title: "Venues" };

export default async function VenuesPage({ searchParams }: PageProps<"/venues">) {
  const query = parsePageParams(venueListSchema, await searchParams);
  const result = await venueService.list(query);

  return <VenueList {...result} query={query} />;
}
