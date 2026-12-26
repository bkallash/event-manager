import { healthService } from "@/core/container";
import { withApi } from "@/lib/withApi";

export const GET = withApi(async () => Response.json({ data: await healthService.check() }));
