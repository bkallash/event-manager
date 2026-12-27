export type AuditEntry = {
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
};

export interface IAuditRepo {
  record(entry: AuditEntry): Promise<void>;
}
