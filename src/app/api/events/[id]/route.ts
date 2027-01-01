import { eventService } from "@/core/container";
import { AppError } from "@/core/errors";
import { eventEditSchema } from "@/lib/schemas/event";
import { withApi } from "@/lib/withApi";

type Context = { params: Promise<{ id: string }> };

export const GET = withApi("signedIn", async (_request, { params }: Context, actor) => {
  const event = await eventService.details((await params).id, actor);
  if (!event) throw new AppError("NOT_FOUND", "This event does not exist");
  return Response.json({ data: { ...event, forecast: await eventService.forecast(event) } });
});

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
