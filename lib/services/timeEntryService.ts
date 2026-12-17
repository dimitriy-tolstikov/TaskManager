import type { Prisma, TimeEntry } from "@prisma/client";

import { db } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { getOwnedTask } from "@/lib/services/taskService";
import { entryDurationMin, sumEntryMinutes } from "@/lib/timeUtils";
import type { ManualTimeEntryInput, TimeReportQuery } from "@/lib/validation/time";

const activeInclude = {
  task: { select: { id: true, title: true, projectId: true, estimateMin: true } },
} satisfies Prisma.TimeEntryInclude;

export type ActiveTimeEntry = Prisma.TimeEntryGetPayload<{ include: typeof activeInclude }>;

export interface TaskTimeSummary {
  entries: TimeEntry[];
  totalMin: number;
  estimateMin: number | null;
}

export interface TimeReportRow {
  areaId: string;
  areaName: string;
  projectId: string;
  projectName: string;
  totalMin: number;
}

export function findActiveTimer(userId: string): Promise<ActiveTimeEntry | null> {
  return db.timeEntry.findFirst({
    where: { userId, endedAt: null },
    include: activeInclude,
    orderBy: { startedAt: "desc" },
  });
}

export async function startTimer(userId: string, taskId: string): Promise<ActiveTimeEntry> {
  await getOwnedTask(userId, taskId);
  const active = await findActiveTimer(userId);
  if (active) {
    if (active.taskId === taskId) {
      return active;
    }
    throw new ConflictError("Остановите текущий таймер перед запуском нового");
  }
  return db.timeEntry.create({
    data: { userId, taskId },
    include: activeInclude,
  });
}

export async function stopTimer(userId: string): Promise<TimeEntry> {
  const active = await findActiveTimer(userId);
  if (!active) {
    throw new NotFoundError("Нет активного таймера");
  }
  const endedAt = new Date();
  const durationMin = entryDurationMin({ ...active, endedAt, durationMin: null }, endedAt);
  return db.timeEntry.update({
    where: { id: active.id },
    data: { endedAt, durationMin },
  });
}

export async function addManualEntry(
  userId: string,
  taskId: string,
  input: ManualTimeEntryInput,
): Promise<TimeEntry> {
  await getOwnedTask(userId, taskId);
  const startedAt = input.startedAt ?? new Date();
  const endedAt = new Date(startedAt.getTime() + input.durationMin * 60_000);
  return db.timeEntry.create({
    data: {
      userId,
      taskId,
      startedAt,
      endedAt,
      durationMin: input.durationMin,
    },
  });
}

export async function listEntriesForTask(userId: string, taskId: string): Promise<TaskTimeSummary> {
  const task = await getOwnedTask(userId, taskId);
  const entries = await db.timeEntry.findMany({
    where: { userId, taskId: task.id },
    orderBy: { startedAt: "desc" },
  });
  return {
    entries,
    totalMin: sumEntryMinutes(entries),
    estimateMin: task.estimateMin,
  };
}

export async function getTimeReport(
  userId: string,
  query: TimeReportQuery,
): Promise<TimeReportRow[]> {
  const entries = await db.timeEntry.findMany({
    where: {
      userId,
      startedAt: { gte: query.from, lte: query.to },
    },
    include: {
      task: {
        select: {
          project: {
            select: {
              id: true,
              name: true,
              area: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });
  const totals = new Map<string, TimeReportRow>();
  const now = new Date();
  for (const entry of entries) {
    const minutes = entryDurationMin(entry, now);
    const project = entry.task.project;
    const key = project.id;
    const existing = totals.get(key);
    if (existing) {
      existing.totalMin += minutes;
      continue;
    }
    totals.set(key, {
      areaId: project.area.id,
      areaName: project.area.name,
      projectId: project.id,
      projectName: project.name,
      totalMin: minutes,
    });
  }
  return [...totals.values()].sort((a, b) => b.totalMin - a.totalMin);
}
