const timeZone = "Asia/Gaza";
const day = 24 * 60 * 60 * 1000;

const wallFormat = new Intl.DateTimeFormat("sv-SE", { timeZone, dateStyle: "short", timeStyle: "short" });
const displayFormat = new Intl.DateTimeFormat("en-GB", { timeZone, dateStyle: "full", timeStyle: "short" });

export const toGazaInput = (instant: Date) => wallFormat.format(instant).replace(" ", "T");

export const formatGaza = (instant: Date) => displayFormat.format(instant);

export const formatGazaRange = (start: Date, end: Date) => displayFormat.formatRange(start, end);

export function fromGazaInput(value: string) {
  const wall = Date.parse(`${value}Z`);
  if (Number.isNaN(wall)) return undefined;
  return [wall - day, wall + day]
    .map((near) => new Date(wall - (Date.parse(`${toGazaInput(new Date(near))}Z`) - near)))
    .find((instant) => toGazaInput(instant) === value);
}
