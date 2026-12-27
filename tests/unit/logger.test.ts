import { afterEach, describe, expect, it, vi } from "vitest";

import { logError, logEvent } from "@/lib/logger";

afterEach(() => {
  vi.restoreAllMocks();
});

function parseWritten(spy: { mock: { calls: unknown[][] } }, call = 0): Record<string, unknown> {
  const chunk = spy.mock.calls[call]?.[0];
  expect(typeof chunk).toBe("string");
  return JSON.parse(String(chunk)) as Record<string, unknown>;
}

describe("logger", () => {
  it("logEvent writes one JSON line with ts/level/event/fields to stdout", () => {
    const spy = vi.spyOn(process.stdout, "write").mockReturnValue(true);

    logEvent("reminder.push_failed", { reminderId: "r1", sent: 2 });

    expect(spy.mock.calls).toHaveLength(1);
    const line = parseWritten(spy);
    expect(line.level).toBe("info");
    expect(line.event).toBe("reminder.push_failed");
    expect(line.reminderId).toBe("r1");
    expect(line.sent).toBe(2);
    expect(typeof line.ts).toBe("string");
    expect(String(spy.mock.calls[0][0]).endsWith("\n")).toBe(true);
  });

  it("logError writes error message and stack to stderr", () => {
    const spy = vi.spyOn(process.stderr, "write").mockReturnValue(true);

    logError("webhook.delivery_failed", new Error("boom"), { subscriptionId: "s1" });

    const line = parseWritten(spy);
    expect(line.level).toBe("error");
    expect(line.event).toBe("webhook.delivery_failed");
    expect(line.subscriptionId).toBe("s1");
    const error = line.error as { message: string; stack: string };
    expect(error.message).toBe("boom");
    expect(error.stack).toContain("boom");
  });

  it("logError accepts non-Error values", () => {
    const spy = vi.spyOn(process.stderr, "write").mockReturnValue(true);

    logError("worker.tick_failed", "plain failure");

    expect((parseWritten(spy).error as { message: string }).message).toBe("plain failure");
  });

  it("does not throw on cyclic objects, BigInt or nested Errors in fields", () => {
    const out = vi.spyOn(process.stdout, "write").mockReturnValue(true);
    const errOut = vi.spyOn(process.stderr, "write").mockReturnValue(true);
    const cyclic: Record<string, unknown> = { id: "x" };
    cyclic.self = cyclic;

    expect(() => logEvent("test.cyclic", { cyclic, count: BigInt(10) })).not.toThrow();
    expect(() => logError("test.cyclic_error", new Error("x"), { cyclic })).not.toThrow();

    const eventLine = parseWritten(out);
    expect((eventLine.cyclic as { self: string }).self).toBe("[Circular]");
    expect(eventLine.count).toBe("10");
    expect(parseWritten(errOut).event).toBe("test.cyclic_error");
  });
});
