import mongoose from "mongoose";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/auth/[...all]/route";
import { prisma } from "@/lib/prisma";
import { withApi } from "@/lib/withApi";
import { createActor, password } from "./actors";
import { resetDatabases } from "./helpers";

beforeEach(resetDatabases);

afterAll(async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
});

const adminOnly = withApi(["admin"], async (request, context, actor) =>
  Response.json({ data: actor }),
);
const signedIn = withApi("signedIn", async () => new Response(null, { status: 204 }));

function get(handler: typeof signedIn, cookie = "") {
  return handler(new Request("http://localhost/api/venues", { headers: { cookie } }), undefined);
}

function authPost(path: string, body: object, cookie = "") {
  return POST(
    new Request(`${process.env.BETTER_AUTH_URL}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: process.env.BETTER_AUTH_URL!, cookie },
      body: JSON.stringify(body),
    }),
  );
}

async function roleOf(id: string) {
  return (await prisma.user.findUniqueOrThrow({ where: { id } })).role;
}

describe("access control", () => {
  it("returns 401 without a session or with a forged one", async () => {
    expect((await get(signedIn)).status).toBe(401);
    expect((await get(adminOnly, "better-auth.session_token=forged.value")).status).toBe(401);
  });

  it.each(["attendee", "organizer"] as const)("returns 403 to an %s on an admin route", async (role) => {
    const { cookie } = await createActor(role);

    expect((await get(adminOnly, cookie)).status).toBe(403);
    expect((await get(signedIn, cookie)).status).toBe(204);
  });

  it("passes the actor to an allowed handler", async () => {
    const { actor, cookie } = await createActor("admin");

    expect(await (await get(adminOnly, cookie)).json()).toEqual({ data: actor });
  });

  it("applies a role change on the next request", async () => {
    const { actor, cookie } = await createActor("admin");
    await prisma.user.update({ where: { id: actor.id }, data: { role: "attendee" } });

    expect((await get(adminOnly, cookie)).status).toBe(403);
  });
});

describe("auth routes", () => {
  it.each([
    "set-role",
    "create-user",
    "update-user",
    "set-user-password",
    "impersonate-user",
    "stop-impersonating",
    "ban-user",
    "unban-user",
    "remove-user",
    "get-user",
    "list-users",
    "list-user-sessions",
    "revoke-user-session",
    "revoke-user-sessions",
    "has-permission",
  ])("does not serve /admin/%s, even to an admin", async (name) => {
    const { actor, cookie } = await createActor("admin");

    for (const path of [`/admin/${name}`, `/admin/${name}/`]) {
      const response = await authPost(path, { userId: actor.id, role: "attendee" }, cookie);
      expect(response.status).toBe(404);
    }
    expect(await roleOf(actor.id)).toBe("admin");
  });

  it.each(["update-user", "change-email", "delete-user"])(
    "does not serve /%s, so a user cannot change their own role or bypass the audit",
    async (name) => {
      const { actor, cookie } = await createActor("attendee");
      const body = { role: "admin", name: "Changed", newEmail: "changed@example.com", password };

      expect((await authPost(`/${name}`, body, cookie)).status).toBe(404);
      expect(await prisma.user.findUniqueOrThrow({ where: { id: actor.id } })).toMatchObject({
        role: "attendee",
        name: actor.name,
        email: actor.email,
      });
    },
  );

  it("creates an attendee when sign-up asks for admin", async () => {
    const response = await authPost("/sign-up/email", {
      name: "Visitor",
      email: "visitor@example.com",
      password,
      role: "admin",
    });
    const { user } = await response.json();

    expect(await roleOf(user.id)).toBe("attendee");
  });

  it.each([
    { name: "  " },
    { password: "short" },
    { password: "p".repeat(129) },
  ])("rejects a sign-up with %o", async (invalid) => {
    const body = { name: "Visitor", email: "visitor@example.com", password, ...invalid };

    expect((await authPost("/sign-up/email", body)).status).toBe(400);
    expect(await prisma.user.count()).toBe(0);
  });

  it("answers a wrong password and an unknown email identically", async () => {
    const { actor } = await createActor();

    const [wrong, unknown] = await Promise.all(
      [
        { email: actor.email, password: "not-the-password" },
        { email: "nobody@example.com", password },
      ].map(async (body) => {
        const response = await authPost("/sign-in/email", body);
        return { status: response.status, body: await response.json() };
      }),
    );

    expect(wrong.status).toBe(401);
    expect(unknown).toEqual(wrong);
  });
});
