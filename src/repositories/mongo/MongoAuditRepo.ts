import type { AuditEntry, IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { ActivityLogListQuery } from "@/lib/schemas/activityLog";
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

  async list({ action, entityType, order, page, pageSize }: ActivityLogListQuery) {
    await connectMongo();
    const filter = { ...(action && { action }), ...(entityType && { entityType }) };
    const direction = order === "asc" ? 1 : -1;
    const [documents, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ timestamp: direction, _id: direction })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);
    const items = documents.map(({ _id, metadata, ...entry }) => ({
      ...entry,
      id: String(_id),
      metadata: JSON.parse(JSON.stringify(metadata ?? {})),
    }));
    return { items, total };
  }

  async filterValues() {
    await connectMongo();
    const [actions, entityTypes] = await Promise.all([AuditLog.distinct("action"), AuditLog.distinct("entityType")]);
    return { actions: actions.sort(), entityTypes: entityTypes.sort() };
  }
}
