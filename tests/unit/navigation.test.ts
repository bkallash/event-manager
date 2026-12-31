import { expect, test } from "vitest";
import { isActive, navigation, navigationFor } from "@/lib/navigation";

const active = (pathname: string) =>
  navigation.filter(({ href }) => isActive(pathname, href)).map(({ label }) => label);

test("marks the module for its own page and nested pages only", () => {
  expect(active("/events")).toEqual(["Events"]);
  expect(active("/events/abc")).toEqual(["Events"]);
  expect(active("/events-archive")).toEqual([]);
  expect(active("/")).toEqual([]);
});

const everyone = ["Dashboard", "Events", "Venues", "Registrations"];

test.each([
  ["attendee", [...everyone, "Profile"]],
  ["organizer", [...everyone, "Budget Estimator", "Profile"]],
  ["admin", [...everyone, "Users", "Budget Estimator", "Activity Logs", "Profile"]],
] as const)("shows an %s only the modules they can open", (role, labels) => {
  expect(navigationFor(role).map(({ label }) => label)).toEqual(labels);
});
