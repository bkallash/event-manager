import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import { log } from "@/lib/logger";

const publicPaths = ["/login", "/sign-up", "/api/health"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  log("info", "incoming request", { method: request.method, path: pathname });

  if (publicPaths.includes(pathname) || pathname.startsWith("/api/auth/")) return;
  if (getSessionCookie(request)) return;

  if (pathname.startsWith("/api/")) {
    return Response.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to continue" } },
      { status: 401 },
    );
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!_next/|manifest\\.webmanifest$|icon\\.svg$|icon-\\d+\\.png$).*)"],
};
