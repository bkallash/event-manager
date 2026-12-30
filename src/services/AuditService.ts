import type { IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { IUserRepo } from "@/core/interfaces/IUserRepo";
import type { ActivityLogListQuery } from "@/lib/schemas/activityLog";

export class AuditService {
  constructor(
    private readonly audit: IAuditRepo,
    private readonly users: IUserRepo,
  ) {}

  async list(query: ActivityLogListQuery) {
    const { items, total } = await this.audit.list(query);
    const names = await this.users.namesByIds([...new Set(items.map((entry) => entry.actorId))]);
    return {
      items: items.map((entry) => ({ ...entry, actorName: names.get(entry.actorId) ?? entry.actorId })),
      total,
    };
  }

  filterValues() {
    return this.audit.filterValues();
  }
}
