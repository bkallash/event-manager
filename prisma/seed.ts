import { roles } from "@/core/actor";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function main() {
  const password = process.env.SEED_PASSWORD ?? "";
  if (password.length < 8) throw new Error("Set SEED_PASSWORD to at least 8 characters");

  for (const role of roles) {
    const email = `${role}@example.com`;
    if (await prisma.user.findUnique({ where: { email } })) continue;
    const name = `Demo ${role[0].toUpperCase()}${role.slice(1)}`;
    await auth.api.createUser({ body: { email, password, name, role } });
  }
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
