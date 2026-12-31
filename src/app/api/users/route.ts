import { userService } from "@/core/container";
import { userListSchema } from "@/lib/schemas/user";
import { withApi } from "@/lib/withApi";

export const GET = withApi(["admin"], async (request) => {
  const query = userListSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  const { items, total } = await userService.list(query);
  return Response.json({ data: items, meta: { page: query.page, pageSize: query.pageSize, total } });
});
