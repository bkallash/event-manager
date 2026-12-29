import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { config, proxy } from "@/proxy";

function visit(path: string, cookie = "") {
  return proxy(new NextRequest(`http://localhost${path}`, { headers: { cookie } }));
}

describe("proxy", () => {
  const info = vi.spyOn(console, "info").mockImplementation(() => {});
  afterEach(() => vi.clearAllMocks());

  it.each(["/", "/dashboard", "/events/abc", "/login-help"])(
    "redirects a signed-out request for %s to /login",
    (path) => {
      expect(visit(path)?.headers.get("location")).toBe("http://localhost/login");
    },
  );

  it("answers a signed-out API request with 401 in the error format", async () => {
    const response = visit("/api/venues");

    expect(response?.status).toBe(401);
    expect(await response?.json()).toEqual({
      error: { code: "UNAUTHORIZED", message: "Sign in to continue" },
    });
  });

  it.each(["/login", "/sign-up", "/api/health", "/api/auth/get-session"])(
    "lets %s through without a cookie",
    (path) => {
      expect(visit(path)).toBeUndefined();
    },
  );

  it.each(["better-auth.session_token", "__Secure-better-auth.session_token"])(
    "lets a request with a %s cookie through",
    (name) => {
      expect(visit("/dashboard", `${name}=anything`)).toBeUndefined();
    },
  );

  it("logs one line with method and path, never the query string", () => {
    visit("/login?email=visitor@example.com");

    expect(info).toHaveBeenCalledOnce();
    expect(JSON.parse(info.mock.calls[0][0])).toMatchObject({ method: "GET", path: "/login" });
    expect(info.mock.calls[0][0]).not.toContain("visitor");
  });

  it("skips static files and nothing else", () => {
    const matches = (path: string) => new RegExp(`^${config.matcher[0]}$`).test(path);

    for (const path of ["/_next/static/a.js", "/manifest.webmanifest", "/icon.svg", "/icon-192.png"]) {
      expect(matches(path)).toBe(false);
    }
    for (const path of ["/", "/dashboard", "/api/venues", "/events/icon.svg"]) {
      expect(matches(path)).toBe(true);
    }
  });
});
