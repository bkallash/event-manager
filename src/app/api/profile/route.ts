import { userService } from "@/core/container";
import { profileSchema } from "@/lib/schemas/profile";
import { withApi } from "@/lib/withApi";

export const PATCH = withApi("signedIn", async (request, context, actor) => {
  const input = profileSchema.parse(await request.json());
  return Response.json({ data: await userService.updateName(actor, input) });
});
