import { registrationService } from "@/core/container";
import { registrationSchema } from "@/lib/schemas/registration";
import { withApi } from "@/lib/withApi";

export const POST = withApi("signedIn", async (request, _context, actor) => {
  const { eventId } = registrationSchema.parse(await request.json());
  return Response.json({ data: await registrationService.register(eventId, actor) }, { status: 201 });
});
