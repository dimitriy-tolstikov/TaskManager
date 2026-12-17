"use client";

import { WorkloadDashboardView } from "@/components/dashboard/WorkloadDashboardView";
import { GoalsTodaySection } from "@/components/goals/GoalsTodaySection";
import { type TaskActions } from "@/components/tasks/TaskRow";
import { TodaySection } from "@/components/today/TodaySection";
import {
  acknowledgeGoalInstance,
  type AreaDto,
  type GoalsDashboardDto,
  type TaskDto,
} from "@/lib/apiClient";
import { useWorkloadDashboard } from "@/lib/hooks/useWorkloadDashboard";
import { splitTodayTasks } from "@/lib/todayUtils";

interface TodayViewProps {
  tasks: TaskDto[];
  areas: AreaDto[];
  isLoading: boolean;
  actions: TaskActions;
  dashboard: GoalsDashboardDto;
  onGoalsChanged: () => Promise<void>;
}

export function TodayView({
  tasks,
  areas,
  isLoading,
  actions,
  dashboard,
  onGoalsChanged,
}: TodayViewProps) {
  const { data: workload, isLoading: workloadLoading } = useWorkloadDashboard();

  if (isLoading) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Загрузка…</p>;
  }
  const sections = splitTodayTasks(tasks, new Date());
  const colorByAreaId = new Map(areas.map((area) => [area.id, area.color]));
  const areaColor = (task: TaskDto) => colorByAreaId.get(task.project.areaId);

  async function handleAck(instanceId: string) {
    await acknowledgeGoalInstance(instanceId);
    await onGoalsChanged();
  }

  return (
    <div className="space-y-6">
      <WorkloadDashboardView data={workload} isLoading={workloadLoading} />
      <GoalsTodaySection dashboard={dashboard} onAck={(id) => void handleAck(id)} />
      <TodaySection
        title="Просроченные"
        titleClassName="text-destructive"
        tasks={sections.overdue}
        actions={actions}
        areaColor={areaColor}
      />
      <TodaySection
        title="Сегодня"
        tasks={sections.dueToday}
        actions={actions}
        areaColor={areaColor}
      />
      <TodaySection
        title="В работе без срока"
        tasks={sections.inProgressWithoutDue}
        actions={actions}
        areaColor={areaColor}
      />
    </div>
  );
}
