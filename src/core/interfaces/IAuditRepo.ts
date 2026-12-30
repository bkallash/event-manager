import type { ActivityLogListQuery } from "@/lib/schemas/activityLog";
import type { ListResult } from "@/lib/schemas/list";

export type AuditEntry = {
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
};

export type StoredAuditEntry = AuditEntry & { id: string; timestamp: Date };

export interface IAuditRepo {
  record(entry: AuditEntry): Promise<void>;
  list(query: ActivityLogListQuery): Promise<ListResult<StoredAuditEntry>>;
  filterValues(): Promise<{ actions: string[]; entityTypes: string[] }>;
}
