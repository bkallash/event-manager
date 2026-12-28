import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  MONGODB_URI: z.string().min(1),
  OPEN_METEO_BASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  GMAIL_USER: z.email(),
  GMAIL_APP_PASSWORD: z.string().min(1),
});

export function getEnv(source: Record<string, string | undefined> = process.env) {
  const result = schema.safeParse(source);
  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join("."));
    throw new Error(`Missing or invalid environment variables: ${names.join(", ")}`);
  }
  return result.data;
}
