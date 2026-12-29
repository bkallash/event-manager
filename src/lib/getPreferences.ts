import { cache } from "react";
import { preferencesService } from "@/core/container";
import { log } from "@/lib/logger";
import { defaultPreferences } from "@/lib/schemas/preferences";
import { getCurrentActor } from "@/lib/session";

export const getPreferences = cache(async () => {
  const actor = await getCurrentActor().catch((error) => {
    log("error", "session read failed", { error: String(error) });
    return undefined;
  });
  return actor ? preferencesService.get(actor.id) : defaultPreferences;
});
