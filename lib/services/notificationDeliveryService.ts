import type { InAppNotificationType } from "@prisma/client";

import { logError } from "@/lib/logger";
import {
  createInAppNotificationIfNew,
  type CreateInAppNotificationInput,
} from "@/lib/services/inAppNotificationService";
import { sendPushToUser } from "@/lib/services/webPushService";

export type DeliverNotificationInput = CreateInAppNotificationInput & {
  /** When false, only in-app history is written (rare). Default: also send web push. */
  push?: boolean;
};

export interface DeliverNotificationResult {
  /** A new in-app notification row was created (not deduplicated). */
  created: boolean;
}

export async function deliverUserNotification(
  userId: string,
  input: DeliverNotificationInput,
): Promise<DeliverNotificationResult> {
  const { push = true, ...notification } = input;
  const row = await createInAppNotificationIfNew(userId, notification);
  if (!row) {
    return { created: false };
  }
  if (push) {
    try {
      await sendPushToUser(userId, {
        title: notification.title,
        body: notification.body,
        url: notification.url,
      });
    } catch (error: unknown) {
      logError("notification.webpush_failed", error, { userId, type: notification.type });
    }
  }
  return { created: true };
}

export async function deliverTaskReminder(userId: string, task: { id: string; title: string }) {
  return deliverUserNotification(userId, {
    type: "TASK_REMINDER",
    title: "Напоминание о задаче",
    body: task.title,
    url: `/?task=${task.id}`,
    taskId: task.id,
  });
}

export async function deliverGoalClosingNotification(
  userId: string,
  goalName: string,
  goalInstanceId: string,
) {
  const body = `Осталось 15 минут: «${goalName}»`;
  return deliverUserNotification(userId, {
    type: "GOAL_CLOSING",
    title: "Цель скоро завершится",
    body,
    url: "/?view=today",
    dedupKey: `goal-instance:${goalInstanceId}:closing`,
  });
}

export async function deliverMorningDigest(userId: string, body: string, digestDateKey: string) {
  return deliverUserNotification(userId, {
    type: "MORNING_DIGEST",
    title: "Утренний дайджест",
    body,
    url: "/?view=today",
    dedupKey: `digest:${digestDateKey}`,
  });
}

export function taskDeadlineDedupKey(
  taskId: string,
  kind: "approaching" | "soon" | "overdue",
  dueAt: Date,
): string {
  return `task:${taskId}:${kind}:${dueAt.getTime()}`;
}

export async function deliverDeadlineNotification(
  userId: string,
  task: { id: string; title: string; dueAt: Date },
  kind: "approaching" | "soon" | "overdue",
): Promise<DeliverNotificationResult> {
  const type: InAppNotificationType =
    kind === "approaching"
      ? "DEADLINE_APPROACHING"
      : kind === "soon"
        ? "DEADLINE_SOON"
        : "DEADLINE_OVERDUE";

  const title =
    kind === "approaching"
      ? "Дедлайн менее чем через сутки"
      : kind === "soon"
        ? "Дедлайн менее чем через час"
        : "Срок задачи истёк";

  return deliverUserNotification(userId, {
    type,
    title,
    body: task.title,
    url: `/?task=${task.id}`,
    taskId: task.id,
    dedupKey: taskDeadlineDedupKey(task.id, kind, task.dueAt),
  });
}
