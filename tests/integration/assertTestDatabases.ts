type Env = Record<string, string | undefined>;

const names = ["DATABASE_URL", "DATABASE_URL_UNPOOLED", "MONGODB_URI"];

function parse(url: string) {
  const [, hosts = "", database = ""] = /^[a-z+]+:\/\/(?:[^@/]*@)?([^/?]+)\/([^?]*)/i.exec(url) ?? [];
  const host = hosts.toLowerCase().replace(/:\d+/g, "").replace(/^([^.,]+)-pooler(?=\.)/, "$1");
  return { target: `${host}/${database}`, database };
}

export function assertTestDatabases(test: Env | undefined, main: Env = {}) {
  if (!test) throw new Error("Refusing to run integration tests: .env.test is missing");
  if (!main.DATABASE_URL) {
    throw new Error("Refusing to run integration tests: DATABASE_URL in .env is needed to rule out production");
  }
  const production = new Set(names.flatMap((name) => (main[name] ? [parse(main[name]).target] : [])));
  for (const name of names) {
    const url = test[name];
    if (!url) throw new Error(`Refusing to run integration tests: ${name} is missing in .env.test`);
    const { target, database } = parse(url);
    if (!database) throw new Error(`Refusing to run integration tests: ${name} names no database`);
    if (production.has(target)) {
      throw new Error(`Refusing to run integration tests: ${name} in .env.test is the same database as in .env`);
    }
    if (name === "MONGODB_URI" && !/test/i.test(database)) {
      throw new Error(`Refusing to run integration tests: the ${name} database name must contain "test"`);
    }
  }
}
