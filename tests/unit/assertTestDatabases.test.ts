import { describe, expect, it } from "vitest";
import { assertTestDatabases } from "../integration/assertTestDatabases";

const main = {
  DATABASE_URL: "postgresql://app:secret@ep-main-123-pooler.eu.aws.neon.tech/neondb?sslmode=require",
  DATABASE_URL_UNPOOLED: "postgresql://app:secret@ep-main-123.eu.aws.neon.tech/neondb?sslmode=require",
  MONGODB_URI: "mongodb+srv://app:secret@cluster.example.mongodb.net/ceh?retryWrites=true",
};

const test = {
  DATABASE_URL: "postgresql://app:secret@ep-branch-456-pooler.eu.aws.neon.tech/neondb?sslmode=require",
  DATABASE_URL_UNPOOLED: "postgresql://app:secret@ep-branch-456.eu.aws.neon.tech/neondb?sslmode=require",
  MONGODB_URI: "mongodb+srv://app:secret@cluster.example.mongodb.net/ceh_test?retryWrites=true",
};

describe("assertTestDatabases", () => {
  it("accepts a Neon branch with the same database name and a separate Mongo database", () => {
    expect(() => assertTestDatabases(test, main)).not.toThrow();
  });

  it("refuses when .env has no database to compare against", () => {
    expect(() => assertTestDatabases(test)).toThrow("needed to rule out production");
  });

  it("refuses without .env.test", () => {
    expect(() => assertTestDatabases(undefined, main)).toThrow(".env.test is missing");
  });

  it.each(["DATABASE_URL", "DATABASE_URL_UNPOOLED", "MONGODB_URI"])("refuses without %s", (name) => {
    expect(() => assertTestDatabases({ ...test, [name]: "" }, main)).toThrow(`${name} is missing`);
  });

  it.each([
    ["DATABASE_URL", main.DATABASE_URL],
    ["DATABASE_URL", main.DATABASE_URL_UNPOOLED],
    ["DATABASE_URL_UNPOOLED", main.DATABASE_URL],
    ["DATABASE_URL_UNPOOLED", "postgres://other@EP-MAIN-123.eu.aws.neon.tech:5432/neondb"],
    ["MONGODB_URI", main.MONGODB_URI],
  ])("refuses a production %s", (name, url) => {
    expect(() => assertTestDatabases({ ...test, [name]: url }, main)).toThrow("same database as in .env");
  });

  it("requires test in the Mongo database name", () => {
    const uri = "mongodb://a.example.com:27017,b.example.com:27017/ceh";

    expect(() => assertTestDatabases({ ...test, MONGODB_URI: uri }, main)).toThrow('must contain "test"');
  });

  it("refuses a URL that names no database", () => {
    const url = "postgresql://app@ep-branch-456.eu.aws.neon.tech";

    expect(() => assertTestDatabases({ ...test, DATABASE_URL: url }, main)).toThrow("names no database");
  });
});
