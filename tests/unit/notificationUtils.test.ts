import { describe, expect, it } from "vitest";

import { formatRelativeTime } from "@/lib/notificationUtils";

describe("formatRelativeTime", () => {
  const now = new Date("2026-06-01T12:00:00Z").getTime();

  it("formats minutes", () => {
    const iso = new Date(now - 5 * 60_000).toISOString();
    expect(formatRelativeTime(iso, now)).toBe("5 мин назад");
  });

  it("formats just now", () => {
    const iso = new Date(now - 30_000).toISOString();
    expect(formatRelativeTime(iso, now)).toBe("только что");
  });
});