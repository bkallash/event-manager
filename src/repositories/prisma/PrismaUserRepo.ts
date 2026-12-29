import type { IUserRepo } from "@/core/interfaces/IUserRepo";
import { prisma } from "@/lib/prisma";

export class PrismaUserRepo implements IUserRepo {
  async updateName(id: string, name: string) {
    await prisma.user.update({ where: { id }, data: { name } });
  }
}
