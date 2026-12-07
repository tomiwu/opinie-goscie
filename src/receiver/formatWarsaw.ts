const WARSAW = "Europe/Warsaw";

export function formatWarsawDateTime(iso: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    timeZone: WARSAW,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(iso));
}

export function warsawDayBoundsUtc(isoDate: string, end: boolean): string {
  if (end) return warsawInstantUtc(isoDate, 23, 59, 59, 999);
  return warsawInstantUtc(isoDate, 0, 0, 0, 0);
}

function warsawInstantUtc(
  isoDate: string,
  hour: number,
  minute: number,
  second: number,
  ms: number,
): string {
  const parts = isoDate.split("-").map((p) => Number.parseInt(p, 10));
  const year = parts[0] ?? 0;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  return zonedInstantUtc(year, month, day, hour, minute, second, ms).toISOString();
}

function zonedInstantUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  ms: number,
): Date {
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, second, ms));
  const offset = zoneOffsetMs(WARSAW, utcGuess);
  return new Date(utcGuess.getTime() - offset);
}

function zoneOffsetMs(timeZone: string, date: Date): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = Object.fromEntries(dtf.formatToParts(date).map((part) => [part.type, part.value]));
  const asUtc = Date.UTC(
    Number(parts["year"]),
    Number(parts["month"]) - 1,
    Number(parts["day"]),
    Number(parts["hour"]),
    Number(parts["minute"]),
    Number(parts["second"]),
    date.getMilliseconds(),
  );
  return asUtc - date.getTime();
}
