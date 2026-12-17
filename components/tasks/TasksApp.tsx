"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { CalendarView } from "@/components/calendar/CalendarView";
import { GoalsOverdueBadge } from "@/components/goals/GoalsOverdueBadge";
import { GoalsView } from "@/components/goals/GoalsView";
import { KanbanBoard } from "@/components/kanban/KanbanBoard";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { QuickAdd } from "@/components/tasks/QuickAdd";
import { TaskDialog } from "@/components/tasks/TaskDialog";
import { TaskFiltersPanel } from "@/components/tasks/TaskFiltersPanel";
import { TaskList } from "@/components/tasks/TaskList";
import { ViewTabs, type TaskView } from "@/components/tasks/ViewTabs";
import { TimeReportView } from "@/components/time/TimeReportView";
import { TodayView } from "@/components/today/TodayView";
import { listTags, type AreaDto, type TagDto, type TaskFilterState } from "@/lib/apiClient";
import {
  calendarRangeFilters,
  initialCalendarState,
  type CalendarState,
} from "@/lib/calendarUtils";
import { groupOverdueGoals } from "@/lib/goalGrouping";
import { useActiveTimer } from "@/lib/hooks/useActiveTimer";
import { useAreas } from "@/lib/hooks/useAreas";
import { useGoalsDashboard } from "@/lib/hooks/useGoalsDashboard";
import { useTaskActions } from "@/lib/hooks/useTaskActions";
import { useTasks } from "@/lib/hooks/useTasks";

function viewHeading(view: TaskView, areas: AreaDto[], filters: TaskFilterState): string {
  if (view === "goals") {
    return "Цели";
  }
  if (view === "time") {
    return "Отчёт по времени";
  }
  if (filters.projectId) {
    const area = areas.find((item) => item.id === filters.areaId);
    const project = area?.projects.find((item) => item.id === filters.projectId);
    return area && project ? `${area.name} / ${project.name}` : "Задачи";
  }
  if (filters.areaId) {
    return areas.find((item) => item.id === filters.areaId)?.name ?? "Задачи";
  }
  return "Все задачи";
}

// The Today view derives its sections from due dates, so the status/overdue
// panel filters would only break it; the rest (area, project, search) applies.
// The Calendar view additionally limits tasks to the visible date range.
function scopedFilters(
  view: TaskView,
  filters: TaskFilterState,
  calendar: CalendarState,
): TaskFilterState {
  if (view === "today") {
    return { ...filters, status: undefined, overdue: undefined };
  }
  if (view === "calendar") {
    return { ...filters, ...calendarRangeFilters(calendar) };
  }
  return filters;
}

interface TasksAppBodyProps {
  view: TaskView;
  areas: AreaDto[];
  filters: TaskFilterState;
  calendar: CalendarState;
  tasks: ReturnType<typeof useTasks>["tasks"];
  isLoading: boolean;
  tags: TagDto[];
  dashboard: ReturnType<typeof useGoalsDashboard>["dashboard"];
  actions: ReturnType<typeof useTaskActions>["actions"];
  onQuickAdd: ReturnType<typeof useTaskActions>["onQuickAdd"];
  onStatusChange: ReturnType<typeof useTaskActions>["onStatusChange"];
  onMoveToDay: ReturnType<typeof useTaskActions>["onMoveToDay"];
  onViewChange: (view: TaskView) => void;
  onFiltersChange: (filters: TaskFilterState) => void;
  onCalendarChange: (calendar: CalendarState) => void;
  onGoalsRefresh: () => Promise<void>;
  activeTaskId: string | null;
  activeStartedAt: string | null;
  onStartTimer: (taskId: string) => Promise<void>;
  onStopTimer: () => Promise<void>;
  initialTheme?: string;
}

function TasksAppBody({
  view,
  areas,
  filters,
  calendar,
  tasks,
  isLoading,
  tags,
  dashboard,
  actions,
  onQuickAdd,
  onStatusChange,
  onMoveToDay,
  onViewChange,
  onFiltersChange,
  onCalendarChange,
  onGoalsRefresh,
  activeTaskId,
  activeStartedAt,
  onStartTimer,
  onStopTimer,
  initialTheme,
}: TasksAppBodyProps) {
  return (
    <main className="flex h-screen flex-1 flex-col gap-3 overflow-y-auto p-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">{viewHeading(view, areas, filters)}</h1>
        <div className="flex items-center gap-3">
          <GoalsOverdueBadge
            count={groupOverdueGoals(dashboard.overdue).length}
            onClick={() => onViewChange("today")}
          />
          <ThemeToggle initialTheme={initialTheme} />
          <ViewTabs view={view} onChange={onViewChange} />
        </div>
      </div>
      {view !== "goals" && view !== "time" && <QuickAdd onAdd={onQuickAdd} />}
      {view !== "today" && view !== "goals" && view !== "time" && (
        <TaskFiltersPanel filters={filters} tags={tags} onChange={onFiltersChange} />
      )}
      {view === "list" && (
        <TaskList
          tasks={tasks}
          isLoading={isLoading}
          {...actions}
          activeTaskId={activeTaskId}
          activeStartedAt={activeStartedAt}
          onStartTimer={onStartTimer}
          onStopTimer={onStopTimer}
        />
      )}
      {view === "kanban" && (
        <KanbanBoard
          tasks={tasks}
          isLoading={isLoading}
          onStatusChange={onStatusChange}
          onOpen={actions.onOpen}
        />
      )}
      {view === "today" && (
        <TodayView
          tasks={tasks}
          areas={areas}
          isLoading={isLoading}
          actions={actions}
          dashboard={dashboard}
          onGoalsChanged={onGoalsRefresh}
        />
      )}
      {view === "goals" && <GoalsView areas={areas} onDashboardRefresh={onGoalsRefresh} />}
      {view === "time" && <TimeReportView />}
      {view === "calendar" && (
        <CalendarView
          tasks={tasks}
          areas={areas}
          isLoading={isLoading}
          state={calendar}
          onStateChange={onCalendarChange}
          actions={{ onOpen: actions.onOpen, onMove: onMoveToDay }}
        />
      )}
    </main>
  );
}

export function TasksApp({
  userEmail,
  initialTheme,
}: {
  userEmail: string;
  initialTheme?: string;
}) {
  const { areas, refresh: refreshAreas } = useAreas();
  const { dashboard, refresh: refreshGoalsDashboard } = useGoalsDashboard();
  const [filters, setFilters] = useState<TaskFilterState>({});
  const [view, setView] = useState<TaskView>("list");
  const [calendar, setCalendar] = useState<CalendarState>(initialCalendarState);
  const {
    tasks,
    isLoading,
    refresh: refreshTasks,
    setTasks,
  } = useTasks(scopedFilters(view, filters, calendar));
  const [tags, setTags] = useState<TagDto[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [urlTaskDismissed, setUrlTaskDismissed] = useState(false);
  const urlTaskId = useMemo(
    () =>
      typeof window === "undefined"
        ? null
        : new URLSearchParams(window.location.search).get("task"),
    [],
  );
  const deepLinkedTaskId =
    !urlTaskDismissed && urlTaskId && tasks.some((task) => task.id === urlTaskId)
      ? urlTaskId
      : null;
  const effectiveSelectedTaskId = selectedTaskId ?? deepLinkedTaskId;
  const selectedTask = tasks.find((task) => task.id === effectiveSelectedTaskId) ?? null;

  const refreshData = useCallback(async () => {
    await Promise.all([refreshAreas(), refreshTasks(), refreshGoalsDashboard()]);
    setTags(await listTags());
  }, [refreshAreas, refreshTasks, refreshGoalsDashboard]);

  useEffect(() => {
    void listTags().then(setTags);
  }, []);

  const { active, start, stop } = useActiveTimer();

  const handleStopTimer = useCallback(async () => {
    await stop();
    await refreshTasks();
  }, [stop, refreshTasks]);

  const { actions, onQuickAdd, onStatusChange, onMoveToDay } = useTaskActions({
    tasks,
    filters,
    setTasks,
    refreshTasks,
    refreshData,
    onOpen: (task) => setSelectedTaskId(task.id),
  });

  return (
    <div className="flex">
      <AppSidebar
        areas={areas}
        filters={filters}
        userEmail={userEmail}
        onFiltersChange={setFilters}
        onDataChanged={refreshData}
      />
      <TasksAppBody
        view={view}
        areas={areas}
        filters={filters}
        calendar={calendar}
        tasks={tasks}
        isLoading={isLoading}
        tags={tags}
        dashboard={dashboard}
        actions={actions}
        onQuickAdd={onQuickAdd}
        onStatusChange={onStatusChange}
        onMoveToDay={onMoveToDay}
        onViewChange={setView}
        onFiltersChange={setFilters}
        onCalendarChange={setCalendar}
        onGoalsRefresh={refreshGoalsDashboard}
        activeTaskId={active?.taskId ?? null}
        activeStartedAt={active?.startedAt ?? null}
        onStartTimer={start}
        onStopTimer={handleStopTimer}
        initialTheme={initialTheme}
      />
      <TaskDialog
        task={selectedTask}
        areas={areas}
        onClose={() => {
          if (deepLinkedTaskId) {
            setUrlTaskDismissed(true);
          }
          setSelectedTaskId(null);
        }}
        onChanged={refreshData}
        activeTaskId={active?.taskId ?? null}
        activeStartedAt={active?.startedAt ?? null}
        onStartTimer={start}
        onStopTimer={handleStopTimer}
      />
    </div>
  );
}
