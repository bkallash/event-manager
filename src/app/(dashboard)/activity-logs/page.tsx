import type { Metadata } from "next";
import { ModulePlaceholder } from "@/components/ModulePlaceholder";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Activity Logs" };

export default async function ActivityLogsPage() {
  await requireRole("admin");
  return <ModulePlaceholder />;
}
