export type WeekStartsOn = 0 | 1;

export type TimeFormat = "12" | "24";

export interface DateTimePreferences {
  weekStartsOn: WeekStartsOn;
  timeFormat: TimeFormat;
}

export const DEFAULT_DATE_TIME_PREFERENCES: DateTimePreferences = {
  weekStartsOn: 1,
  timeFormat: "24",
};

const WEEKDAY_LABELS_MONDAY: readonly string[] = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const WEEKDAY_LABELS_SUNDAY: readonly string[] = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

export function weekdayLabels(weekStartsOn: WeekStartsOn = 1): readonly string[] {
  return weekStartsOn === 0 ? WEEKDAY_LABELS_SUNDAY : WEEKDAY_LABELS_MONDAY;
}

export function normalizeDateTimePreferences(
  input: Partial<{ weekStartsOn: number; timeFormat: string }> | null | undefined,
): DateTimePreferences {
  const weekStartsOn = input?.weekStartsOn === 0 ? 0 : 1;
  const timeFormat = input?.timeFormat === "12" ? "12" : "24";
  return { weekStartsOn, timeFormat };
}

export function formatDueDate(dueAt: string, preferences: DateTimePreferences): string {
  return new Date(dueAt).toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: preferences.timeFormat === "12",
  });
}

/** Display label for the deadline picker trigger. */
export function formatDueDateTimeLabel(
  localValue: string,
  preferences: DateTimePreferences,
): string {
  if (!localValue) {
    return "Не задан";
  }
  const date = new Date(localValue);
  if (Number.isNaN(date.getTime())) {
    return localValue;
  }
  return date.toLocaleString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: preferences.timeFormat === "12",
  });
}

export interface LocalDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

export function parseLocalDateTimeValue(value: string): LocalDateTimeParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
  };
}

export function toLocalDateTimeValue(parts: LocalDateTimeParts): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

export function localPartsFromDate(date: Date): LocalDateTimeParts {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
  };
}

export function dateFromLocalParts(parts: LocalDateTimeParts): Date {
  return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, 0, 0);
}

/** Converts 24h clock to 12h display parts. */
export function to12Hour(hour24: number): { hour12: number; period: "AM" | "PM" } {
  const period: "AM" | "PM" = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return { hour12, period };
}

export function from12Hour(hour12: number, period: "AM" | "PM"): number {
  if (period === "AM") {
    return hour12 === 12 ? 0 : hour12;
  }
  return hour12 === 12 ? 12 : hour12 + 12;
}
