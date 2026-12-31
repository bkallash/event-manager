import { userService } from "@/core/container";
import { roleSchema } from "@/lib/schemas/user";
import { withApi } from "@/lib/withApi";

type Context = { params: Promise<{ id: string }> };

export const PATCH = withApi(["admin"], async (request, { params }: Context, actor) => {
  const input = roleSchema.parse(await request.json());
  return Response.json({ data: await userService.changeRole(actor, (await params).id, input) });
});
