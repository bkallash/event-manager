import { eventService } from "@/core/container";
import { eventSchema } from "@/lib/schemas/event";
import { withApi } from "@/lib/withApi";

export const POST = withApi(["organizer", "admin"], async (request, _context, actor) => {
  const input = eventSchema.parse(await request.json());
  return Response.json({ data: await eventService.create(input, actor) }, { status: 201 });
});
