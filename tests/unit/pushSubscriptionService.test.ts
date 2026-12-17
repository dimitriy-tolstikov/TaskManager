import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/lib/db";
import { upsertPushSubscription } from "@/lib/services/pushSubscriptionService";

vi.mock("@/lib/db", () => ({
  db: {
    pushSubscription: { upsert: vi.fn() },
  },
}));

const pushUpsert = vi.mocked(db.pushSubscription.upsert);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("upsertPushSubscription", () => {
  it("stores endpoint and keys for the user", async () => {
    pushUpsert.mockResolvedValue({ id: "sub-1" } as never);

    await upsertPushSubscription(
      "user-1",
      {
        endpoint: "https://push.example/1",
        keys: { p256dh: "p", auth: "a" },
      },
      "TestAgent",
    );

    expect(pushUpsert.mock.calls[0][0]).toMatchObject({
      where: { endpoint: "https://push.example/1" },
      create: {
        userId: "user-1",
        endpoint: "https://push.example/1",
        p256dh: "p",
        auth: "a",
        userAgent: "TestAgent",
      },
    });
  });
});
