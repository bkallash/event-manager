import { z } from "zod";

export const PAGE_SIZES = [10, 25, 50] as const;
export const DEFAULT_PAGE_SIZE = 10;

export function listSchema<const Sort extends string, Filters extends z.ZodRawShape>(
  sortable: readonly [Sort, ...Sort[]],
  filters: Filters,
) {
  return z.object({
    q: z
      .string()
      .trim()
      .max(100)
      .refine((value) => !value.includes("\0"))
      .default(""),
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    pageSize: z.coerce.number().pipe(z.literal(PAGE_SIZES)).default(DEFAULT_PAGE_SIZE),
    sort: z.enum(sortable).default(sortable[0]),
    order: z.enum(["asc", "desc"]).default("asc"),
    ...filters,
  });
}

export function parsePageParams<Schema extends z.ZodType>(
  schema: Schema,
  params: Record<string, string | string[] | undefined>,
  defaults: { pageSize?: number } = {},
): z.output<Schema> {
  const result = schema.safeParse({ ...defaults, ...params });
  if (result.success) return result.data;
  const invalid = new Set(result.error.issues.map((issue) => issue.path[0]));
  const valid = Object.fromEntries(Object.entries(params).filter(([key]) => !invalid.has(key)));
  return schema.parse({ ...defaults, ...valid });
}

export type ListResult<Item> = { items: Item[]; total: number };
