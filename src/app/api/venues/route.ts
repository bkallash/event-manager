import { venueService } from "@/core/container";
import { venueListSchema } from "@/lib/schemas/venue";
import { withApi } from "@/lib/withApi";

export const GET = withApi("signedIn", async (request) => {
  const query = venueListSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  const { items, total } = await venueService.list(query);
  return Response.json({ data: items, meta: { page: query.page, pageSize: query.pageSize, total } });
});
