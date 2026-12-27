import type { Goal, GoalInstance } from "@prisma/client";

import { db } from "@/lib/db";
import { logError } from "@/lib/logger";
import { getDashboard, type DashboardEntry } from "@/lib/services/goalDashboardService";
import { deliverGoalClosingNotification } from "@/lib/services/notificationDeliveryService";

const CLOSING_WINDOW_MS = 15 * 60_000;

type CandidateInstance = GoalInstance & {
  goal: Goal;
};

export async function processGoalClosingPushes(now: Date = new Date()): Promise<number> {
  const candidates = await findClosingPushCandidates(now);
  if (candidates.length === 0) {
    return 0;
  }
  const dashboardByUser = new Map<string, Awaited<ReturnType<typeof getDashboard>>>();
  let sent = 0;
  for (const instance of candidates) {
    const userId = instance.goal.userId;
    let dashboard = dashboardByUser.get(userId);
    if (!dashboard) {
      dashboard = await getDashboard(userId, now);
      dashboardByUser.set(userId, dashboard);
    }
    const entry = dashboard.current.find((item) => item.instanceId === instance.id);
    if (!entry || isDashboardEntryDone(entry)) {
      continue;
    }
    try {
      const { created } = await deliverGoalClosingNotification(
        userId,
        instance.goal.name,
        instance.id,
      );
      if (created) {
        await markClosingPushSent(instance.id, now);
      }
      sent += 1;
    } catch (error: unknown) {
      logError("goal_push.failed", error, { instanceId: instance.id });
    }
  }
  return sent;
}

function findClosingPushCandidates(now: Date): Promise<CandidateInstance[]> {
  const latestEnd = new Date(now.getTime() + CLOSING_WINDOW_MS);
  return db.goalInstance.findMany({
    where: {
      closingPushSentAt: null,
      windowStart: { lte: now },
      windowEnd: { gte: now, lte: latestEnd },
      goal: { active: true },
    },
    include: { goal: true },
  });
}

function isDashboardEntryDone(entry: DashboardEntry): boolean {
  return entry.targets.every((target) => target.done >= target.required);
}

async function markClosingPushSent(instanceId: string, sentAt: Date): Promise<void> {
  await db.goalInstance.update({
    where: { id: instanceId },
    data: { closingPushSentAt: sentAt },
  });
}
