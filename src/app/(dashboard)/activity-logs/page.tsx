import type { Metadata } from "next";
import { auditService } from "@/core/container";
import { getPreferences } from "@/lib/getPreferences";
import { activityLogListSchema } from "@/lib/schemas/activityLog";
import { parsePageParams } from "@/lib/schemas/list";
import { requireRole } from "@/lib/session";
import { ActivityLogList } from "./ActivityLogList";

export const metadata: Metadata = { title: "Activity Logs" };

const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Gaza" });

export default async function ActivityLogsPage({ searchParams }: PageProps<"/activity-logs">) {
  await requireRole("admin");
  const { pageSize } = await getPreferences();
  const query = parsePageParams(activityLogListSchema, await searchParams, { pageSize });
  const [{ items, total }, values] = await Promise.all([auditService.list(query), auditService.filterValues()]);
  const rows = items.map((entry) => ({ ...entry, time: dateTime.format(entry.timestamp) }));

  return <ActivityLogList rows={rows} total={total} query={query} {...values} />;
}
