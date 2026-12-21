"use client";

import type { TaskStatus } from "@prisma/client";
import { useMemo } from "react";

import { CalendarView } from "@/components/calendar/CalendarView";
import { GoalsView } from "@/components/goals/GoalsView";
import { KanbanBoard } from "@/components/kanban/KanbanBoard";
import { TaskList } from "@/components/tasks/TaskList";
import type { TaskView } from "@/components/tasks/ViewTabs";
import { TimeReportView } from "@/components/time/TimeReportView";
import { TodayView } from "@/components/today/TodayView";
import type { AreaDto, TaskFilterState } from "@/lib/apiClient";
import type { CalendarState } from "@/lib/calendarUtils";
import type { useGoalsDashboard } from "@/lib/hooks/useGoalsDashboard";
import type { useTaskActions } from "@/lib/hooks/useTaskActions";
import type { useTasks } from "@/lib/hooks/useTasks";
import { applyTaskListDisplay } from "@/lib/taskListDisplay";

interface TasksAppViewContentProps {
  view: TaskView;
  tasks: ReturnType<typeof useTasks>["tasks"];
  areas: AreaDto[];
  isLoading: boolean;
  calendar: CalendarState;
  filters: TaskFilterState;
  dashboard: ReturnType<typeof useGoalsDashboard>["dashboard"];
  actions: ReturnType<typeof useTaskActions>["actions"];
  onStatusChange: (task: ReturnType<typeof useTasks>["tasks"][number], status: TaskStatus) => void;
  onMoveToDay: ReturnType<typeof useTaskActions>["onMoveToDay"];
  onGoalsRefresh: () => Promise<void>;
  onCalendarChange: (calendar: CalendarState) => void;
  activeTaskId: string | null;
  activeStartedAt: string | null;
  onStartTimer: (taskId: string) => Promise<void>;
  onStopTimer: () => Promise<void>;
  selectionMode: boolean;
  selectedIds: Set<string>;
  onSelectedIdsChange: (ids: Set<string>) => void;
}

export function TasksAppViewContent({
  view,
  tasks,
  areas,
  isLoading,
  calendar,
  filters,
  dashboard,
  actions,
  onStatusChange,
  onMoveToDay,
  onGoalsRefresh,
  onCalendarChange,
  activeTaskId,
  activeStartedAt,
  onStartTimer,
  onStopTimer,
  selectionMode,
  selectedIds,
  onSelectedIdsChange,
}: TasksAppViewContentProps) {
  const listTasks = useMemo(
    () =>
      applyTaskListDisplay(tasks, {
        hideCompleted: filters.hideCompleted,
        statusFilter: filters.status,
        sort: filters.sort,
      }),
    [tasks, filters.hideCompleted, filters.status, filters.sort],
  );

  if (view === "list") {
    return (
      <TaskList
        tasks={listTasks}
        isLoading={isLoading}
        {...actions}
        activeTaskId={activeTaskId}
        activeStartedAt={activeStartedAt}
        onStartTimer={onStartTimer}
        onStopTimer={onStopTimer}
        selectionMode={selectionMode}
        selectedIds={selectedIds}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
  }
  if (view === "kanban") {
    return (
      <KanbanBoard
        tasks={tasks}
        isLoading={isLoading}
        onStatusChange={onStatusChange}
        onOpen={actions.onOpen}
      />
    );
  }
  if (view === "today") {
    return (
      <TodayView
        tasks={tasks}
        areas={areas}
        isLoading={isLoading}
        actions={actions}
        dashboard={dashboard}
        onGoalsChanged={onGoalsRefresh}
      />
    );
  }
  if (view === "goals") {
    return <GoalsView areas={areas} onDashboardRefresh={onGoalsRefresh} />;
  }
  if (view === "time") {
    return <TimeReportView />;
  }
  return (
    <CalendarView
      tasks={tasks}
      areas={areas}
      isLoading={isLoading}
      state={calendar}
      onStateChange={onCalendarChange}
      actions={{ onOpen: actions.onOpen, onMove: onMoveToDay }}
    />
  );
}
