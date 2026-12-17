import { describe, expect, it } from "vitest";

import { buildDigestBody, shouldSendDigest } from "@/lib/services/digestService";

describe("buildDigestBody", () => {
  it("summarizes task and goal counts", () => {
    const body = buildDigestBody({
      dueTodayCount: 2,
      overdueCount: 1,
      inProgressCount: 0,
      goalsCurrent: 1,
      goalsOverdue: 0,
    });
    expect(body).toContain("Сегодня: 2 задачи");
    expect(body).toContain("Просрочено: 1");
    expect(body).toContain("Цели:");
  });

  it("returns a friendly empty message", () => {
    expect(
      buildDigestBody({
        dueTodayCount: 0,
        overdueCount: 0,
        inProgressCount: 0,
        goalsCurrent: 0,
        goalsOverdue: 0,
      }),
    ).toBe("На сегодня задач нет. Хорошего дня!");
  });
});

describe("shouldSendDigest", () => {
  it("skips when disabled or already sent today", () => {
    const now = new Date("2026-12-17T05:00:00.000Z"); // 08:00 Moscow
    expect(
      shouldSendDigest({ digestEnabled: false, digestHour: 8, digestLastSentOn: null }, now),
    ).toBe(false);
    expect(
      shouldSendDigest({ digestEnabled: true, digestHour: 8, digestLastSentOn: "2026-12-17" }, now),
    ).toBe(false);
  });

  it("sends at the configured hour in Europe/Moscow", () => {
    const atHour = new Date("2026-12-17T05:00:00.000Z");
    const wrongHour = new Date("2026-12-17T06:00:00.000Z");
    const settings = { digestEnabled: true, digestHour: 8, digestLastSentOn: null };
    expect(shouldSendDigest(settings, atHour)).toBe(true);
    expect(shouldSendDigest(settings, wrongHour)).toBe(false);
  });
});
