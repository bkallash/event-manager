import { model, Schema } from "mongoose";

const schema = new Schema(
  {
    actorId: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
    timestamp: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

schema.index({ timestamp: -1 });
schema.index({ entityType: 1, timestamp: -1 });

export const AuditLog = model("AuditLog", schema, "audit_logs", { overwriteModels: true });
