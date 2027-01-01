import { eventService } from "@/core/container";
import { AppError } from "@/core/errors";
import { withApi } from "@/lib/withApi";

type Context = { params: Promise<{ id: string }> };

export const GET = withApi("signedIn", async (_request, { params }: Context, actor) => {
  const event = await eventService.details((await params).id, actor);
  if (!event) throw new AppError("NOT_FOUND", "This event does not exist");
  return Response.json({ data: { ...event, forecast: await eventService.forecast(event) } });
});
