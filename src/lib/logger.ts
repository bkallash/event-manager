export function log(
  level: "info" | "error",
  message: string,
  fields: Record<string, unknown> = {},
) {
  console[level](JSON.stringify({ time: new Date().toISOString(), level, message, ...fields }));
}
