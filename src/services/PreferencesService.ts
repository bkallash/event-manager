import type { Actor } from "@/core/actor";
import type { IAuditRepo } from "@/core/interfaces/IAuditRepo";
import type { IPreferencesRepo } from "@/core/interfaces/IPreferencesRepo";
import { log } from "@/lib/logger";
import { defaultPreferences, type Preferences } from "@/lib/schemas/preferences";

export class PreferencesService {
  constructor(
    private readonly preferences: IPreferencesRepo,
    private readonly audit: IAuditRepo,
  ) {}

  async get(userId: string) {
    try {
      return (await this.preferences.find(userId)) ?? defaultPreferences;
    } catch (error) {
      log("error", "preferences read failed", { userId, error: String(error) });
      return defaultPreferences;
    }
  }

  async update(actor: Actor, changes: Partial<Preferences>) {
    const saved = await this.preferences.save(actor.id, changes);
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "UPDATE",
      entityType: "preferences",
      entityId: actor.id,
      metadata: changes,
    });
    return saved;
  }
}
