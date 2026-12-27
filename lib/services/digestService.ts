import type { TaskDto } from "@/lib/apiClient";
import { db } from "@/lib/db";
import { DEFAULT_DIGEST_TIMEZONE, localDateKey, localHour } from "@/lib/digestTimezone";
import { logError } from "@/lib/logger";
import { getDashboard } from "@/lib/services/goalDashboardService";
import { deliverMorningDigest } from "@/lib/services/notificationDeliveryService";
import { splitTodayTasks } from "@/lib/todayUtils";

export interface DigestSettings {
  digestEnabled: boolean;
  digestHour: number;
}

export function buildDigestBody(summary: {
  dueTodayCount: number;
  overdueCount: number;
  inProgressCount: number;
  goalsCurrent: number;
  goalsOverdue: number;
}): string {
  const lines: string[] = [];
  if (summary.dueTodayCount > 0) {
    lines.push(`Сегодня: ${summary.dueTodayCount} ${pluralTasks(summary.dueTodayCount)}`);
  }
  if (summary.overdueCount > 0) {
    lines.push(`Просрочено: ${summary.overdueCount}`);
  }
  if (summary.inProgressCount > 0) {
    lines.push(`В работе без срока: ${summary.inProgressCount}`);
  }
  const goalParts: string[] = [];
  if (summary.goalsCurrent > 0) {
    goalParts.push(`${summary.goalsCurrent} активных целей`);
  }
  if (summary.goalsOverdue > 0) {
    goalParts.push(`${summary.goalsOverdue} просроченных окон`);
  }
  if (goalParts.length > 0) {
    lines.push(`Цели: ${goalParts.join(", ")}`);
  }
  if (lines.length === 0) {
    return "На сегодня задач нет. Хорошего дня!";
  }
  return lines.join(" · ");
}

function pluralTasks(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return "задача";
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
    return "задачи";
  }
  return "задач";
}

async function loadOpenTasksForDigest(userId: string): Promise<TaskDto[]> {
  const rows = await db.task.findMany({
    where: {
      project: { area: { userId } },
      status: { notIn: ["DONE", "CANCELLED"] },
    },
    select: {
      id: true,
      projectId: true,
      title: true,
      description: true,
      status: true,
      priority: true,
      dueAt: true,
      estimateMin: true,
      completedAt: true,
      createdAt: true,
      subtasks: true,
      reminders: true,
      tags: { include: { tag: true } },
      project: { select: { id: true, name: true, areaId: true } },
      recurrence: true,
    },
  });
  return rows.map((row) => ({
    ...row,
    dueAt: row.dueAt?.toISOString() ?? null,
    completedAt: row.completedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    reminders: row.reminders.map((r) => ({
      ...r,
      sentAt: r.sentAt?.toISOString() ?? null,
    })),
    recurrence: row.recurrence,
  })) as TaskDto[];
}

export async function sendMorningDigestForUser(
  userId: string,
  now: Date = new Date(),
): Promise<boolean> {
  const tasks = await loadOpenTasksForDigest(userId);
  const { overdue, dueToday, inProgressWithoutDue } = splitTodayTasks(tasks, now);
  const dashboard = await getDashboard(userId, now);
  const body = buildDigestBody({
    dueTodayCount: dueToday.length,
    overdueCount: overdue.length,
    inProgressCount: inProgressWithoutDue.length,
    goalsCurrent: dashboard.current.length,
    goalsOverdue: dashboard.overdue.length,
  });
  const dateKey = localDateKey(now, DEFAULT_DIGEST_TIMEZONE);
  const { created } = await deliverMorningDigest(userId, body, dateKey);
  return created;
}

export function shouldSendDigest(
  settings: DigestSettings & { digestLastSentOn: string | null },
  now: Date,
  timeZone = DEFAULT_DIGEST_TIMEZONE,
): boolean {
  if (!settings.digestEnabled) {
    return false;
  }
  const todayKey = localDateKey(now, timeZone);
  if (settings.digestLastSentOn === todayKey) {
    return false;
  }
  return localHour(now, timeZone) === settings.digestHour;
}

export async function processMorningDigests(now: Date = new Date()): Promise<number> {
  const users = await db.user.findMany({
    where: { digestEnabled: true },
    select: { id: true, digestHour: true, digestEnabled: true, digestLastSentOn: true },
  });
  let sent = 0;
  for (const user of users) {
    if (
      !shouldSendDigest(
        {
          digestEnabled: user.digestEnabled,
          digestHour: user.digestHour,
          digestLastSentOn: user.digestLastSentOn,
        },
        now,
      )
    ) {
      continue;
    }
    try {
      const created = await sendMorningDigestForUser(user.id, now);
      if (!created) {
        continue;
      }
      await db.user.update({
        where: { id: user.id },
        data: { digestLastSentOn: localDateKey(now, DEFAULT_DIGEST_TIMEZONE) },
      });
      sent += 1;
    } catch (error: unknown) {
      logError("digest.send_failed", error, { userId: user.id });
    }
  }
  return sent;
}
