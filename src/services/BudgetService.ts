import { AppError } from "@/core/errors";
import type { IVenueRepo } from "@/core/interfaces/IVenueRepo";
import type { BudgetInput } from "@/lib/schemas/budget";
import { calculateBudget } from "@/services/calculateBudget";

export class BudgetService {
  constructor(private readonly venues: IVenueRepo) {}

  async estimate(input: BudgetInput) {
    const venue = await this.venues.findById(input.venueId);
    if (!venue) throw new AppError("NOT_FOUND", "Venue not found");
    if (input.expectedAttendees > venue.capacity) {
      throw new AppError("VALIDATION", "Invalid input", [
        { path: "expectedAttendees", message: `At most ${venue.capacity} at this venue` },
      ]);
    }
    return calculateBudget(input, venue.hourlyRate);
  }
}
