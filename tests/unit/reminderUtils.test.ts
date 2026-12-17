import { describe, expect, it } from "vitest";

import { formatReminderOffset, isReminderDue, reminderFireAt } from "@/lib/reminderUtils";

describe("reminderFireAt", () => {
  it("subtracts offset from due date", () => {
    const dueAt = new Date("2026-01-10T12:00:00Z");
    expect(reminderFireAt(dueAt, 30).toISOString()).toBe("2026-01-10T11:30:00.000Z");
  });
});

describe("isReminderDue", () => {
  const dueAt = new Date("2026-01-10T12:00:00Z");

  it("is due when fire time passed and not sent", () => {
    const now = new Date("2026-01-10T11:31:00Z");
    expect(isReminderDue(dueAt, 30, null, now)).toBe(true);
  });

  it("is not due before fire time", () => {
    const now = new Date("2026-01-10T11:00:00Z");
    expect(isReminderDue(dueAt, 30, null, now)).toBe(false);
  });

  it("is not due without deadline or after send", () => {
    const now = new Date("2026-01-10T12:00:00Z");
    expect(isReminderDue(null, 30, null, now)).toBe(false);
    expect(isReminderDue(dueAt, 30, now, now)).toBe(false);
  });
});

describe("formatReminderOffset", () => {
  it("formats minutes, hours, and days", () => {
    expect(formatReminderOffset(15)).toBe("за 15 мин");
    expect(formatReminderOffset(120)).toBe("за 2 ч");
    expect(formatReminderOffset(2880)).toBe("за 2 дн");
  });
});
