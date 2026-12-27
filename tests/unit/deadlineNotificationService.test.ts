import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/lib/db";
import { processDeadlineNotifications } from "@/lib/services/deadlineNotificationService";
import { deliverDeadlineNotification } from "@/lib/services/notificationDeliveryService";

vi.mock("@/lib/db", () => ({
  db: {
    task: { findMany: vi.fn() },
  },
}));

vi.mock("@/lib/services/notificationDeliveryService", () => ({
  deliverDeadlineNotification: vi.fn(),
}));

const taskFindMany = vi.mocked(db.task.findMany);
const deliverDeadline = vi.mocked(deliverDeadlineNotification);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("processDeadlineNotifications", () => {
  it("sends overdue notification when deadline passed", async () => {
    const now = new Date("2026-01-10T12:00:00Z");
    const dueAt = new Date("2026-01-10T10:00:00Z");
    taskFindMany.mockResolvedValue([
      {
        id: "t1",
        title: "Task",
        dueAt,
        project: { area: { userId: "u1" } },
      },
    ] as never);
    deliverDeadline.mockResolvedValue({ created: true });

    const sent = await processDeadlineNotifications(now);

    expect(sent).toBe(1);
    expect(deliverDeadline).toHaveBeenCalledWith(
      "u1",
      expect.objectContaining({ id: "t1" }),
      "overdue",
    );
  });

  it("sends soon notification within one hour", async () => {
    const now = new Date("2026-01-10T12:00:00Z");
    const dueAt = new Date("2026-01-10T12:30:00Z");
    taskFindMany.mockResolvedValue([
      {
        id: "t1",
        title: "Task",
        dueAt,
        project: { area: { userId: "u1" } },
      },
    ] as never);
    deliverDeadline.mockResolvedValue({ created: true });

    await processDeadlineNotifications(now);

    expect(deliverDeadline).toHaveBeenCalledWith(
      "u1",
      expect.objectContaining({ id: "t1" }),
      "soon",
    );
  });
});
