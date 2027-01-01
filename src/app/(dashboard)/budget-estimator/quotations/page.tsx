import type { Metadata } from "next";
import { budgetService } from "@/core/container";
import { formatGaza } from "@/lib/gazaTime";
import { getPreferences } from "@/lib/getPreferences";
import { quotationListSchema } from "@/lib/schemas/budget";
import { parsePageParams } from "@/lib/schemas/list";
import { requireRole } from "@/lib/session";
import { QuotationList } from "./QuotationList";

export const metadata: Metadata = { title: "Saved quotations" };

export default async function QuotationsPage({ searchParams }: PageProps<"/budget-estimator/quotations">) {
  const actor = await requireRole("organizer", "admin");
  const { pageSize } = await getPreferences();
  const query = parsePageParams(quotationListSchema, await searchParams, { pageSize });
  const { items, total } = await budgetService.list(query, actor);
  const rows = items.map((quotation) => ({ ...quotation, saved: formatGaza(quotation.createdAt) }));

  return <QuotationList rows={rows} total={total} query={query} showOrganizer={actor.role === "admin"} />;
}
