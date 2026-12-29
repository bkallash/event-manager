import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { createAuthMiddleware } from "better-auth/api";
import { admin } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements, userAc } from "better-auth/plugins/admin/access";
import { getEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";

const ac = createAccessControl(defaultStatements);

const adminPlugin = admin({
  ac,
  roles: {
    admin: ac.newRole(adminAc.statements),
    organizer: ac.newRole(userAc.statements),
    attendee: ac.newRole(userAc.statements),
  },
  defaultRole: "attendee",
  adminRoles: ["admin"],
});

const env = getEnv();

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true },
  rateLimit: { storage: "database" },
  hooks: {
    before: createAuthMiddleware(async (context) => {
      if (context.path === "/sign-up/email") delete context.body?.role;
    }),
  },
  disabledPaths: [
    ...Object.values(adminPlugin.endpoints).map((endpoint) => endpoint.path),
    "/update-user",
    "/change-email",
    "/delete-user",
    "/delete-user/callback",
  ],
  plugins: [adminPlugin],
});
