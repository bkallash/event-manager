import type { IHealthRepo } from "@/core/interfaces/IHealthRepo";
import { prisma } from "@/lib/prisma";

export class PrismaHealthRepo implements IHealthRepo {
  async ping() {
    await prisma.user.findFirst({ select: { id: true } });
  }
}
