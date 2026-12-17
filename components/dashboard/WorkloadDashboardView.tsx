"use client";

import type { WorkloadDashboardDto } from "@/lib/client/workload";
import { formatDurationMin } from "@/lib/timeUtils";

interface WorkloadDashboardViewProps {
  data: WorkloadDashboardDto;
  isLoading: boolean;
}

export function WorkloadDashboardView({ data, isLoading }: WorkloadDashboardViewProps) {
  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Загрузка обзора…</p>;
  }

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-4">
      <h2 className="text-sm font-semibold">Обзор недели</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Просроченные задачи" value={String(data.overdueTaskCount)} />
        <StatCard
          label="Время по направлениям"
          value={
            data.hoursByArea.length === 0
              ? "0 ч"
              : formatDurationMin(data.hoursByArea.reduce((sum, row) => sum + row.totalMin, 0))
          }
        />
        <StatCard label="Активные цели" value={String(data.activeGoals.length)} />
      </div>
      {data.hoursByArea.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-medium text-muted-foreground">Часы по направлениям</h3>
          <ul className="space-y-1 text-sm">
            {data.hoursByArea.map((row) => (
              <li key={row.areaId} className="flex justify-between gap-2">
                <span className="truncate">{row.areaName}</span>
                <span className="shrink-0 text-muted-foreground">
                  {formatDurationMin(row.totalMin)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {data.activeGoals.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-medium text-muted-foreground">Прогресс целей</h3>
          <ul className="space-y-2">
            {data.activeGoals.map((goal) => (
              <li key={goal.instanceId}>
                <div className="flex justify-between text-sm">
                  <span className="truncate">{goal.goalName}</span>
                  <span className="shrink-0 text-muted-foreground">
                    {goal.done}/{goal.required}
                  </span>
                </div>
                <GoalProgressBar done={goal.done} required={goal.required} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-muted/30 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

function GoalProgressBar({ done, required }: { done: number; required: number }) {
  const pct = required > 0 ? Math.min(100, Math.round((done / required) * 100)) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}
