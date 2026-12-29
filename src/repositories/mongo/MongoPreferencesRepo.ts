import type { IPreferencesRepo } from "@/core/interfaces/IPreferencesRepo";
import { connectMongo } from "@/lib/mongoose";
import type { Preferences } from "@/lib/schemas/preferences";
import { UserPreferences } from "@/repositories/mongo/UserPreferences";

function toPreferences({ theme, pageSize, emailAlerts }: Preferences): Preferences {
  return { theme, pageSize, emailAlerts };
}

export class MongoPreferencesRepo implements IPreferencesRepo {
  async find(userId: string) {
    await connectMongo();
    const found = await UserPreferences.findOne({ userId }).lean<Preferences>();
    return found && toPreferences(found);
  }

  async save(userId: string, changes: Partial<Preferences>) {
    await connectMongo();
    const saved = await UserPreferences.findOneAndUpdate(
      { userId },
      { $set: changes },
      { upsert: true, returnDocument: "after" },
    ).lean<Preferences>();
    return toPreferences(saved!);
  }

  async alertsEnabled(userIds: string[]) {
    await connectMongo();
    const optedOut = await UserPreferences.distinct("userId", { userId: { $in: userIds }, emailAlerts: false });
    return new Set(userIds).difference(new Set(optedOut));
  }
}
