import { eventService } from "@/core/container";
import { eventEditSchema } from "@/lib/schemas/event";
import { withApi } from "@/lib/withApi";

type Context = { params: Promise<{ id: string }> };

export const PATCH = withApi(["organizer", "admin"], async (request, { params }: Context, actor) => {
  const { id } = await params;
  const body = await request.json();
  const data =
    body?.status === "CANCELLED"
      ? await eventService.cancel(id, actor)
      : await eventService.update(id, eventEditSchema.parse(body), actor);
  return Response.json({ data });
});

export const DELETE = withApi(["organizer", "admin"], async (request, { params }: Context, actor) => {
  await eventService.delete((await params).id, actor);
  return new Response(null, { status: 204 });
});
