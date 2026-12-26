import { ZodError } from "zod";
import { AppError, type ErrorCode } from "@/core/errors";
import { log } from "@/lib/logger";

const statuses: Record<ErrorCode, number> = {
  VALIDATION: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
};

function errorResponse(status: number, code: string, message: string, details?: unknown) {
  return Response.json({ error: { code, message, details } }, { status });
}

function toResponse(error: unknown) {
  if (error instanceof AppError) {
    return errorResponse(statuses[error.code], error.code, error.message, error.details);
  }
  if (error instanceof ZodError) {
    const details = error.issues.map(({ path, message }) => ({ path: path.join("."), message }));
    return errorResponse(400, "VALIDATION", "Invalid input", details);
  }
  if (error instanceof SyntaxError) {
    return errorResponse(400, "VALIDATION", "Invalid JSON");
  }
  return errorResponse(500, "INTERNAL", "Something went wrong");
}

export function withApi<Context>(handler: (request: Request, context: Context) => Promise<Response>) {
  return async (request: Request, context: Context) => {
    const start = Date.now();
    let response: Response;
    let failure: string | undefined;
    try {
      response = await handler(request, context);
    } catch (error) {
      response = toResponse(error);
      if (response.status === 500) {
        failure = error instanceof Error ? error.stack : String(error);
      }
    }
    log(response.status === 500 ? "error" : "info", "request", {
      method: request.method,
      path: new URL(request.url).pathname,
      status: response.status,
      duration: Date.now() - start,
      error: failure,
    });
    return response;
  };
}
