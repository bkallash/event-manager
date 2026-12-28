import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AppError } from "@/core/errors";
import { withApi } from "@/lib/withApi";

vi.mock("@/lib/auth", () => ({ auth: {} }));

async function call(handler: () => Promise<Response>) {
  const request = new Request("http://localhost/api/things?token=hidden", { method: "POST" });
  const response = await withApi("public", handler)(request, undefined);
  return { status: response.status, body: await response.json() };
}

function fail(error: unknown) {
  return call(async () => {
    throw error;
  });
}

describe("withApi", () => {
  const info = vi.spyOn(console, "info").mockImplementation(() => {});
  const failure = vi.spyOn(console, "error").mockImplementation(() => {});
  afterEach(() => vi.clearAllMocks());

  it("passes a success through and logs one line without the query string", async () => {
    const result = await call(async () => Response.json({ data: 1 }, { status: 201 }));

    expect(result).toEqual({ status: 201, body: { data: 1 } });
    expect(info).toHaveBeenCalledOnce();
    expect(JSON.parse(info.mock.calls[0][0])).toMatchObject({
      method: "POST",
      path: "/api/things",
      status: 201,
      duration: expect.any(Number),
    });
    expect(info.mock.calls[0][0]).not.toContain("hidden");
  });

  it.each([
    ["VALIDATION", 400],
    ["UNAUTHORIZED", 401],
    ["FORBIDDEN", 403],
    ["NOT_FOUND", 404],
    ["CONFLICT", 409],
  ] as const)("maps %s to %i", async (code, status) => {
    expect(await fail(new AppError(code, "Nope", ["why"]))).toEqual({
      status,
      body: { error: { code, message: "Nope", details: ["why"] } },
    });
  });

  it("maps a ZodError to 400 with the failing fields", async () => {
    const { error } = z.object({ name: z.string() }).safeParse({});
    const { status, body } = await fail(error);

    expect(status).toBe(400);
    expect(body.error.details).toEqual([{ path: "name", message: expect.any(String) }]);
  });

  it("maps a malformed JSON body to 400", async () => {
    const result = await call(async () => Response.json(await new Response("{").json()));

    expect(result.status).toBe(400);
  });

  it("hides an unexpected error and logs its details", async () => {
    const { status, body } = await fail(new Error("connection refused"));

    expect(status).toBe(500);
    expect(body).toEqual({ error: { code: "INTERNAL", message: "Something went wrong" } });
    expect(failure).toHaveBeenCalledOnce();
    expect(failure.mock.calls[0][0]).toContain("connection refused");
    expect(failure.mock.calls[0][0]).not.toContain("\n");
  });
});
