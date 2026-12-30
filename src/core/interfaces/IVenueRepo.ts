import type { ListResult } from "@/lib/schemas/list";
import type { VenueInput, VenueListQuery } from "@/lib/schemas/venue";

export type Venue = VenueInput & { id: string };

export type VenueOption = Pick<Venue, "id" | "name" | "capacity" | "hourlyRate">;

export interface IVenueRepo {
  list(query: VenueListQuery): Promise<ListResult<Venue>>;
  findById(id: string): Promise<Venue | null>;
  hasUpcomingEventOver(venueId: string, capacity: number): Promise<boolean>;
  create(input: VenueInput): Promise<Venue>;
  update(id: string, input: VenueInput): Promise<Venue>;
  delete(id: string): Promise<Venue>;
  options(): Promise<VenueOption[]>;
}
