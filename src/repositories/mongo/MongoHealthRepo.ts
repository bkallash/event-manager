import type { IHealthRepo } from "@/core/interfaces/IHealthRepo";
import { connectMongo } from "@/lib/mongoose";
import { AuditLog } from "@/repositories/mongo/AuditLog";

export class MongoHealthRepo implements IHealthRepo {
  async ping() {
    await connectMongo();
    await AuditLog.findOne().lean();
  }
}
