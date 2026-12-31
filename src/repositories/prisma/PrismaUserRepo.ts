import type { Role } from "@/core/actor";
import { AppError } from "@/core/errors";
import type { IUserRepo, User } from "@/core/interfaces/IUserRepo";
import { prisma } from "@/lib/prisma";
import type { UserListQuery } from "@/lib/schemas/user";
import { containsText } from "@/repositories/prisma/containsText";

const select = { id: true, name: true, email: true, role: true, createdAt: true };

export class PrismaUserRepo implements IUserRepo {
  async updateName(id: string, name: string) {
    await prisma.user.update({ where: { id }, data: { name } });
  }

  async namesByIds(ids: string[]) {
    const users = await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } });
    return new Map(users.map(({ id, name }) => [id, name]));
  }

  async list({ q, role, sort, order, page, pageSize }: UserListQuery) {
    const where = { role, OR: [{ name: containsText(q) }, { email: containsText(q) }] };
    const [rows, total] = await Promise.all([
      prisma.user.findMany({
        select,
        where,
        orderBy: [{ [sort]: order }, { id: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.user.count({ where }),
    ]);
    return { items: rows as User[], total };
  }

  updateRole(adminId: string, id: string, role: Role) {
    return prisma.$transaction(async (tx) => {
      const admins = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "user" WHERE role = 'admin' ORDER BY id FOR UPDATE`;
      if (!admins.some((admin) => admin.id === adminId)) {
        throw new AppError("FORBIDDEN", "You are not allowed to do this");
      }
      const before = await tx.user.findUnique({ select, where: { id } });
      if (!before) throw new AppError("NOT_FOUND", "User not found");
      const user = await tx.user.update({ select, where: { id }, data: { role } });
      return { user: user as User, from: before.role as Role };
    });
  }
}
