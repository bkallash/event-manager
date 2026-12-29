import { venueService } from "@/core/container";
import { venueSchema } from "@/lib/schemas/venue";
import { withApi } from "@/lib/withApi";

type Context = { params: Promise<{ id: string }> };

export const PATCH = withApi(["admin"], async (request, { params }: Context, actor) => {
  const input = venueSchema.parse(await request.json());
  return Response.json({ data: await venueService.update((await params).id, input, actor) });
});

export const DELETE = withApi(["admin"], async (request, { params }: Context, actor) => {
  await venueService.delete((await params).id, actor);
  return new Response(null, { status: 204 });
});
