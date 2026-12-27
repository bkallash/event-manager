import type { AuditEntry, IAuditRepo } from "@/core/interfaces/IAuditRepo";
import { log } from "@/lib/logger";
import { connectMongo } from "@/lib/mongoose";
import { AuditLog } from "@/repositories/mongo/AuditLog";

export class MongoAuditRepo implements IAuditRepo {
  async record(entry: AuditEntry) {
    try {
      await connectMongo();
      await AuditLog.create(entry);
    } catch (error) {
      const { action, entityType, entityId } = entry;
      log("error", "audit write failed", { action, entityType, entityId, error: String(error) });
    }
  }
}
