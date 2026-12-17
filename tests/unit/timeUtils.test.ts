import { describe, expect, it } from "vitest";

import { entryDurationMin, formatDurationMin, sumEntryMinutes } from "@/lib/timeUtils";

describe("entryDurationMin", () => {
  it("uses durationMin for manual entries", () => {
    const entry = {
      id: "e1",
      taskId: "t1",
      userId: "u1",
      startedAt: new Date("2026-01-01T10:00:00Z"),
      endedAt: new Date("2026-01-01T12:00:00Z"),
      durationMin: 45,
    };
    expect(entryDurationMin(entry)).toBe(45);
  });

  it("computes minutes for a running timer", () => {
    const startedAt = new Date("2026-01-01T10:00:00Z");
    const now = new Date("2026-01-01T10:30:00Z");
    const entry = {
      id: "e1",
      taskId: "t1",
      userId: "u1",
      startedAt,
      endedAt: null,
      durationMin: null,
    };
    expect(entryDurationMin(entry, now)).toBe(30);
  });
});

describe("sumEntryMinutes", () => {
  it("sums mixed entries", () => {
    const entries = [
      {
        id: "e1",
        taskId: "t1",
        userId: "u1",
        startedAt: new Date(),
        endedAt: new Date(),
        durationMin: 10,
      },
      {
        id: "e2",
        taskId: "t1",
        userId: "u1",
        startedAt: new Date("2026-01-01T10:00:00Z"),
        endedAt: new Date("2026-01-01T10:15:00Z"),
        durationMin: null,
      },
    ];
    expect(sumEntryMinutes(entries)).toBe(25);
  });
});

describe("formatDurationMin", () => {
  it("formats hours and minutes in Russian", () => {
    expect(formatDurationMin(90)).toBe("1 ч 30 мин");
    expect(formatDurationMin(60)).toBe("1 ч");
    expect(formatDurationMin(15)).toBe("15 мин");
  });
});
