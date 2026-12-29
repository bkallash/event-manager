import type { Preferences } from "@/lib/schemas/preferences";

export interface IPreferencesRepo {
  find(userId: string): Promise<Preferences | null>;
  save(userId: string, changes: Partial<Preferences>): Promise<Preferences>;
  alertsEnabled(userIds: string[]): Promise<Set<string>>;
}
