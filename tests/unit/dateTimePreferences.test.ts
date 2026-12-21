import { describe, expect, it } from "vitest";

import {
  formatDueDate,
  from12Hour,
  normalizeDateTimePreferences,
  to12Hour,
  toLocalDateTimeValue,
  weekdayLabels,
} from "@/lib/dateTimePreferences";

describe("dateTimePreferences", () => {
  it("defaults to Monday and 24-hour format", () => {
    expect(normalizeDateTimePreferences({})).toEqual({ weekStartsOn: 1, timeFormat: "24" });
    expect(weekdayLabels(1)[0]).toBe("Пн");
    expect(weekdayLabels(0)[0]).toBe("Вс");
  });

  it("formats due dates with 24-hour clock", () => {
    const text = formatDueDate("2026-06-15T14:30:00.000Z", {
      weekStartsOn: 1,
      timeFormat: "24",
    });
    expect(text).toMatch(/\d{2}:\d{2}/);
    expect(text).not.toMatch(/PM|AM/i);
  });

  it("converts between 12h and 24h", () => {
    expect(to12Hour(13)).toEqual({ hour12: 1, period: "PM" });
    expect(from12Hour(1, "PM")).toBe(13);
    expect(toLocalDateTimeValue({ year: 2026, month: 6, day: 1, hour: 9, minute: 5 })).toBe(
      "2026-06-01T09:05",
    );
  });
});
