export type FieldError = { path: string; message: string };

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details: FieldError[] = [],
  ) {
    super(message);
  }
}

export async function callApi<Data>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
): Promise<Data> {
  const response = await fetch(path, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new ApiError("Could not reach the server", 0);
  });
  if (response.status === 204) return undefined as Data;
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      result?.error?.message ?? "Something went wrong",
      response.status,
      result?.error?.details,
    );
  }
  return result.data;
}
