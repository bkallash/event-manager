import { headers } from "next/headers";
import { cache } from "react";
import { preferencesService } from "@/core/container";
import { log } from "@/lib/logger";
import { defaultPreferences } from "@/lib/schemas/preferences";
import { getActor } from "@/lib/session";

export const getPreferences = cache(async () => {
  const requestHeaders = await headers();
  const actor = await getActor(requestHeaders).catch((error) => {
    log("error", "session read failed", { error: String(error) });
    return undefined;
  });
  return actor ? preferencesService.get(actor.id) : defaultPreferences;
});
