import type { Metadata } from "next";
import { venueService } from "@/core/container";
import { requireRole } from "@/lib/session";
import { BudgetEstimator } from "./BudgetEstimator";

export const metadata: Metadata = { title: "Budget Estimator" };

export default async function BudgetEstimatorPage() {
  await requireRole("organizer", "admin");
  return <BudgetEstimator venues={await venueService.options()} />;
}
