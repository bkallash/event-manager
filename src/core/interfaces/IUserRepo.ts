import type { Role } from "@/core/actor";
import type { ListResult } from "@/lib/schemas/list";
import type { UserListQuery } from "@/lib/schemas/user";

export type User = { id: string; name: string; email: string; role: Role; createdAt: Date };

export interface IUserRepo {
  updateName(id: string, name: string): Promise<void>;
  namesByIds(ids: string[]): Promise<Map<string, string>>;
  list(query: UserListQuery): Promise<ListResult<User>>;
  updateRole(adminId: string, id: string, role: Role): Promise<{ user: User; from: Role }>;
}
