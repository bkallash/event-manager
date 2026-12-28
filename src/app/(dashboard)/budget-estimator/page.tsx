import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/ModulePlaceholder";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Budget Estimator" };

export default async function BudgetEstimatorPage() {
  await requireRole("organizer", "admin");
  return <ModulePlaceholder />;
}
