import { preferencesService } from "@/core/container";
import { preferencesChangesSchema } from "@/lib/schemas/preferences";
import { withApi } from "@/lib/withApi";

export const GET = withApi("signedIn", async (request, context, actor) =>
  Response.json({ data: await preferencesService.get(actor.id) }),
);

export const PATCH = withApi("signedIn", async (request, context, actor) => {
  const changes = preferencesChangesSchema.parse(await request.json());
  return Response.json({ data: await preferencesService.update(actor, changes) });
});
