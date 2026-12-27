import type { Goal, GoalInstance } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  db: {
    goalInstance: {
      findMany: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("@/lib/services/goalDashboardService", () => ({
  getDashboard: vi.fn(),
}));

vi.mock("@/lib/services/notificationDeliveryService", () => ({
  deliverGoalClosingNotification: vi.fn(),
}));

import { db } from "@/lib/db";
import { getDashboard } from "@/lib/services/goalDashboardService";
import { processGoalClosingPushes } from "@/lib/services/goalPushService";
import { deliverGoalClosingNotification } from "@/lib/services/notificationDeliveryService";

const goalInstanceFindMany = vi.mocked(db.goalInstance.findMany);
const goalInstanceUpdate = vi.mocked(db.goalInstance.update);
const getDashboardMock = vi.mocked(getDashboard);
const deliverGoalClosingMock = vi.mocked(deliverGoalClosingNotification);

const now = new Date("2026-08-20T11:50:00.000Z");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("processGoalClosingPushes", () => {
  it("sends push once for incomplete current window and marks instance", async () => {
    goalInstanceFindMany.mockResolvedValue([
      {
        id: "inst-1",
        goalId: "goal-1",
        windowStart: new Date("2026-08-20T10:00:00.000Z"),
        windowEnd: new Date("2026-08-20T12:00:00.000Z"),
        acknowledgedAt: null,
        closingPushSentAt: null,
        goal: {
          id: "goal-1",
          userId: "user-1",
          name: "Фокус",
          startTime: 600,
          endTime: 720,
          daysOfWeek: [],
          active: true,
          createdAt: now,
        },
      },
    ] as (GoalInstance & { goal: Goal })[]);
    deliverGoalClosingMock.mockResolvedValue({ created: true });
    getDashboardMock.mockResolvedValue({
      current: [
        {
          instanceId: "inst-1",
          goalId: "goal-1",
          goalName: "Фокус",
          windowStart: new Date("2026-08-20T10:00:00.000Z"),
          windowEnd: new Date("2026-08-20T12:00:00.000Z"),
          targets: [{ targetId: "t-1", label: "Работа", required: 2, done: 1 }],
        },
      ],
      upcomingToday: [],
      overdue: [],
    });

    const sent = await processGoalClosingPushes(now);

    expect(sent).toBe(1);
    expect(deliverGoalClosingMock).toHaveBeenCalledWith("user-1", "Фокус", "inst-1");
    expect(goalInstanceUpdate).toHaveBeenCalledWith({
      where: { id: "inst-1" },
      data: { closingPushSentAt: now },
    });
  });

  it("skips completed goals", async () => {
    goalInstanceFindMany.mockResolvedValue([
      {
        id: "inst-2",
        goalId: "goal-2",
        windowStart: now,
        windowEnd: now,
        acknowledgedAt: null,
        closingPushSentAt: null,
        goal: {
          id: "goal-2",
          userId: "user-1",
          name: "Готово",
          startTime: 0,
          endTime: 60,
          daysOfWeek: [],
          active: true,
          createdAt: now,
        },
      },
    ] as (GoalInstance & { goal: Goal })[]);
    getDashboardMock.mockResolvedValue({
      current: [
        {
          instanceId: "inst-2",
          goalId: "goal-2",
          goalName: "Готово",
          windowStart: now,
          windowEnd: now,
          targets: [{ targetId: "t-2", label: "Работа", required: 1, done: 1 }],
        },
      ],
      upcomingToday: [],
      overdue: [],
    });

    const sent = await processGoalClosingPushes(now);

    expect(sent).toBe(0);
    expect(deliverGoalClosingMock).not.toHaveBeenCalled();
  });
});
