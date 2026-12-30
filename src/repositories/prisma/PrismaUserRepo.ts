import type { IUserRepo } from "@/core/interfaces/IUserRepo";
import { prisma } from "@/lib/prisma";

export class PrismaUserRepo implements IUserRepo {
  async updateName(id: string, name: string) {
    await prisma.user.update({ where: { id }, data: { name } });
  }

  async namesByIds(ids: string[]) {
    const users = await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } });
    return new Map(users.map(({ id, name }) => [id, name]));
  }
}
