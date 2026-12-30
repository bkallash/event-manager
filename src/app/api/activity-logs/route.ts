import { auditService } from "@/core/container";
import { activityLogListSchema } from "@/lib/schemas/activityLog";
import { withApi } from "@/lib/withApi";

export const GET = withApi(["admin"], async (request) => {
  const query = activityLogListSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  const { items, total } = await auditService.list(query);
  return Response.json({ data: items, meta: { page: query.page, pageSize: query.pageSize, total } });
});
