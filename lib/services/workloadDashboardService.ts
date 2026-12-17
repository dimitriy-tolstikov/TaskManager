import { db } from "@/lib/db";
import { getDashboard, type DashboardEntry } from "@/lib/services/goalDashboardService";
import { getTimeReport } from "@/lib/services/timeEntryService";
import { rangeForPeriod } from "@/lib/timeReportRange";

export interface WorkloadAreaHours {
  areaId: string;
  areaName: string;
  totalMin: number;
}

export interface WorkloadGoalProgress {
  instanceId: string;
  goalName: string;
  done: number;
  required: number;
}

export interface WorkloadDashboard {
  hoursByArea: WorkloadAreaHours[];
  overdueTaskCount: number;
  activeGoals: WorkloadGoalProgress[];
}

export async function getWorkloadDashboard(
  userId: string,
  now = new Date(),
): Promise<WorkloadDashboard> {
  const range = rangeForPeriod("week", now);
  const report = await getTimeReport(userId, {
    from: new Date(range.from),
    to: new Date(range.to),
  });
  const dashboard = await getDashboard(userId, now);
  return {
    hoursByArea: aggregateHoursByArea(report),
    overdueTaskCount: await countOverdueTasks(userId, now),
    activeGoals: summarizeCurrentGoals(dashboard.current),
  };
}

function aggregateHoursByArea(
  rows: { areaId: string; areaName: string; totalMin: number }[],
): WorkloadAreaHours[] {
  const totals = new Map<string, WorkloadAreaHours>();
  for (const row of rows) {
    const existing = totals.get(row.areaId);
    if (existing) {
      existing.totalMin += row.totalMin;
      continue;
    }
    totals.set(row.areaId, {
      areaId: row.areaId,
      areaName: row.areaName,
      totalMin: row.totalMin,
    });
  }
  return [...totals.values()].sort((a, b) => b.totalMin - a.totalMin);
}

async function countOverdueTasks(userId: string, now: Date): Promise<number> {
  return db.task.count({
    where: {
      dueAt: { lt: now },
      status: { notIn: ["DONE", "CANCELLED"] },
      project: { area: { userId } },
    },
  });
}

function summarizeCurrentGoals(entries: DashboardEntry[]): WorkloadGoalProgress[] {
  return entries.map((entry) => {
    const required = entry.targets.reduce((sum, target) => sum + target.required, 0);
    const done = entry.targets.reduce((sum, target) => sum + target.done, 0);
    return {
      instanceId: entry.instanceId,
      goalName: entry.goalName,
      done,
      required,
    };
  });
}
