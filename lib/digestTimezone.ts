/**
 * Morning digest local time uses Europe/Moscow by default (FR-16).
 * Worker ticks in UTC; {@link localHour} / {@link localDateKey} map instants to that zone.
 */
export const DEFAULT_DIGEST_TIMEZONE = "Europe/Moscow";

export function localDateKey(date: Date, timeZone = DEFAULT_DIGEST_TIMEZONE): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function localHour(date: Date, timeZone = DEFAULT_DIGEST_TIMEZONE): number {
  const hour = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    hour12: false,
  })
    .formatToParts(date)
    .find((part) => part.type === "hour")?.value;
  return Number(hour ?? 0);
}
