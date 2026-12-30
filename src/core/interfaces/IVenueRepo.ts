import type { ListResult } from "@/lib/schemas/list";
import type { VenueListQuery } from "@/lib/schemas/venue";

export type Venue = {
  id: string;
  name: string;
  location: string;
  capacity: number;
  hourlyRate: string;
  lat: number;
  lng: number;
  isOutdoor: boolean;
};

export type VenueOption = Pick<Venue, "id" | "name" | "capacity" | "hourlyRate">;

export interface IVenueRepo {
  list(query: VenueListQuery): Promise<ListResult<Venue>>;
  options(): Promise<VenueOption[]>;
}
