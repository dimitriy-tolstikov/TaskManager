import { createHmac } from "node:crypto";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/lib/db";
import { dispatchEvent } from "@/lib/services/webhookService";

vi.mock("@/lib/db", () => ({
  db: {
    webhookSubscription: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

const findMany = vi.mocked(db.webhookSubscription.findMany);

describe("dispatchEvent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
  });

  it("POSTs matching subscriptions with HMAC when secret is set", async () => {
    findMany.mockResolvedValue([
      {
        id: "wh-1",
        userId: "user-1",
        url: "https://example.com/hook",
        secret: "super-secret",
        events: ["task.created"],
        enabled: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ] as never);

    dispatchEvent("user-1", "task.created", { task: { id: "t1" } });
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());

    const [url, init] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://example.com/hook");
    const body = init.body as string;
    expect(JSON.parse(body).data.task.id).toBe("t1");
    const headers = init.headers as Record<string, string>;
    const expected = `sha256=${createHmac("sha256", "super-secret").update(body).digest("hex")}`;
    expect(headers["X-Webhook-Signature"]).toBe(expected);
  });
});
