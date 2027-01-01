import { budgetService } from "@/core/container";
import { estimateSchema, quotationListSchema } from "@/lib/schemas/budget";
import { withApi } from "@/lib/withApi";

export const GET = withApi(["organizer", "admin"], async (request, _context, actor) => {
  const query = quotationListSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  const { items, total } = await budgetService.list(query, actor);
  return Response.json({ data: items, meta: { page: query.page, pageSize: query.pageSize, total } });
});

export const POST = withApi(["organizer", "admin"], async (request, _context, actor) => {
  const { save, eventId, ...input } = estimateSchema.parse(await request.json());
  if (!save) return Response.json({ data: await budgetService.estimate(input) });
  return Response.json({ data: await budgetService.save(input, eventId, actor) }, { status: 201 });
});
