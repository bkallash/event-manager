import { expect, test } from "vitest";
import { isActive, navigation } from "@/lib/navigation";

const active = (pathname: string) =>
  navigation.filter(({ href }) => isActive(pathname, href)).map(({ label }) => label);

test("marks the module for its own page and nested pages only", () => {
  expect(active("/events")).toEqual(["Events"]);
  expect(active("/events/abc")).toEqual(["Events"]);
  expect(active("/events-archive")).toEqual([]);
  expect(active("/")).toEqual([]);
});
