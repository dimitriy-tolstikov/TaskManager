import { describe, expect, it } from "vitest";

import { buildIcsCalendar, buildIcsEvent } from "@/lib/services/icsService";

describe("icsService", () => {
  it("builds a VEVENT for a task with dueAt", () => {
    const event = buildIcsEvent({
      id: "task-1",
      title: "Ship; feature",
      description: "Line one\nLine two",
      dueAt: new Date("2026-06-15T14:30:00.000Z"),
    });
    expect(event).toContain("BEGIN:VEVENT");
    expect(event).toContain("UID:task-task-1@taskmanager");
    expect(event).toContain("SUMMARY:Ship\\; feature");
    expect(event).toContain("DTSTART:20260615T143000Z");
  });

  it("wraps events in VCALENDAR", () => {
    const cal = buildIcsCalendar([
      buildIcsEvent({
        id: "a",
        title: "A",
        description: "",
        dueAt: new Date("2026-01-01T00:00:00.000Z"),
      }),
    ]);
    expect(cal).toMatch(/^BEGIN:VCALENDAR/);
    expect(cal).toContain("BEGIN:VEVENT");
  });

  it("returns empty string when no dueAt", () => {
    expect(buildIcsEvent({ id: "x", title: "No due", description: "", dueAt: null })).toBe("");
  });
});
