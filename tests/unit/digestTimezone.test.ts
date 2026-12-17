import { describe, expect, it } from "vitest";

import { localDateKey, localHour } from "@/lib/digestTimezone";

describe("digestTimezone", () => {
  it("maps UTC instants to Europe/Moscow calendar date and hour", () => {
    const instant = new Date("2026-12-17T05:30:00.000Z");
    expect(localDateKey(instant, "Europe/Moscow")).toBe("2026-12-17");
    expect(localHour(instant, "Europe/Moscow")).toBe(8);
  });
});
