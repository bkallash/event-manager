import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { Client } from "pg";
import { assertTestDatabases } from "./assertTestDatabases";

const read = (file: string) => (existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : undefined);

export default async function setup() {
  const env = read(".env.test");
  assertTestDatabases(env, read(".env"));

  const lock = new Client({ connectionString: env!.DATABASE_URL_UNPOOLED });
  await lock.connect();
  try {
    await lock.query("SELECT pg_advisory_lock(hashtext('integration-tests'))");
    execSync("bunx prisma migrate deploy", { env: { ...process.env, ...env }, stdio: "inherit" });
  } catch (error) {
    await lock.end();
    throw error;
  }
  return () => lock.end();
}
