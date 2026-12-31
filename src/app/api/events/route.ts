import { eventService } from "@/core/container";
import { eventListSchema, eventSchema } from "@/lib/schemas/event";
import { withApi } from "@/lib/withApi";

export const GET = withApi("signedIn", async (request, _context, actor) => {
  const query = eventListSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  const { items, total } = await eventService.list(query, actor);
  return Response.json({ data: items, meta: { page: query.page, pageSize: query.pageSize, total } });
});

export const POST = withApi(["organizer", "admin"], async (request, _context, actor) => {
  const input = eventSchema.parse(await request.json());
  return Response.json({ data: await eventService.create(input, actor) }, { status: 201 });
});
