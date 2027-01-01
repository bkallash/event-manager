import { registrationService } from "@/core/container";
import { idSchema, registrationChangeSchema } from "@/lib/schemas/registration";
import { withApi } from "@/lib/withApi";

type Context = { params: Promise<{ id: string }> };

export const PATCH = withApi("signedIn", async (request, { params }: Context, actor) => {
  const id = idSchema.parse((await params).id);
  registrationChangeSchema.parse(await request.json());
  return Response.json({ data: await registrationService.cancel(id, actor) });
});
