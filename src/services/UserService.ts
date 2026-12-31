import type { Actor } from "@/core/actor";
import { AppError } from "@/core/errors";
import type { IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { IUserRepo } from "@/core/interfaces/IUserRepo";
import type { ProfileInput } from "@/lib/schemas/profile";
import type { RoleInput, UserListQuery } from "@/lib/schemas/user";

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

  list(query: UserListQuery) {
    return this.users.list(query);
  }

  async changeRole(actor: Actor, id: string, { role }: RoleInput) {
    if (id === actor.id) throw new AppError("CONFLICT", "You cannot change your own role");
    const { user, from } = await this.users.updateRole(actor.id, id, role);
    if (from !== role) {
      await this.audit.record({
        actorId: actor.id,
        actorRole: actor.role,
        action: "UPDATE_ROLE",
        entityType: "user",
        entityId: id,
        metadata: { from, to: role },
      });
    }
    return user;
  }
}
