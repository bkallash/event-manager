import type { IVenueRepo } from "@/core/interfaces/IVenueRepo";
import type { VenueListQuery } from "@/lib/schemas/venue";

export class VenueService {
  constructor(private readonly venues: IVenueRepo) {}

  list(query: VenueListQuery) {
    return this.venues.list(query);
  }

  options() {
    return this.venues.options();
  }
}
