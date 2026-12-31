import { budgetService } from "@/core/container";
import { budgetSchema } from "@/lib/schemas/budget";
import { withApi } from "@/lib/withApi";

export const POST = withApi(["organizer", "admin"], async (request) => {
  const input = budgetSchema.parse(await request.json());
  return Response.json({ data: await budgetService.estimate(input) });
});
