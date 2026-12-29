import type { Actor } from "@/core/actor";
import type { IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { IUserRepo } from "@/core/interfaces/IUserRepo";
import type { ProfileInput } from "@/lib/schemas/profile";

export class UserService {
  constructor(
    private readonly users: IUserRepo,
    private readonly audit: IAuditRepo,
  ) {}

  async updateName(actor: Actor, { name }: ProfileInput) {
    await this.users.updateName(actor.id, name);
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "UPDATE",
      entityType: "user",
      entityId: actor.id,
      metadata: { name },
    });
    return { name };
  }
}
