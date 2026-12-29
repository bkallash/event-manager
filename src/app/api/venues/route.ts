import { venueService } from "@/core/container";
import { venueListSchema, venueSchema } from "@/lib/schemas/venue";
import { withApi } from "@/lib/withApi";

export const GET = withApi("signedIn", async (request) => {
  const query = venueListSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  const { items, total } = await venueService.list(query);
  return Response.json({ data: items, meta: { page: query.page, pageSize: query.pageSize, total } });
});

export const POST = withApi(["admin"], async (request, context, actor) => {
  const input = venueSchema.parse(await request.json());
  return Response.json({ data: await venueService.create(input, actor) }, { status: 201 });
});
