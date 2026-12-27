const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export function formatRelativeTime(iso: string, now = Date.now()): string {
  const then = new Date(iso).getTime();
  const diff = now - then;
  if (diff < MINUTE_MS) {
    return "только что";
  }
  if (diff < HOUR_MS) {
    const m = Math.floor(diff / MINUTE_MS);
    return `${m} мин назад`;
  }
  if (diff < DAY_MS) {
    const h = Math.floor(diff / HOUR_MS);
    return `${h} ч назад`;
  }
  const d = Math.floor(diff / DAY_MS);
  if (d === 1) {
    return "вчера";
  }
  if (d < 7) {
    return `${d} дн назад`;
  }
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" }).format(then);
}