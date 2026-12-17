"use client";

import type { RefObject } from "react";

import { GoalsOverdueBadge } from "@/components/goals/GoalsOverdueBadge";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { QuickAdd } from "@/components/tasks/QuickAdd";
import { TaskBulkToolbar } from "@/components/tasks/TaskBulkToolbar";
import { TaskFiltersPanel } from "@/components/tasks/TaskFiltersPanel";
import { viewHeading } from "@/components/tasks/tasksAppUtils";
import { TasksAppViewContent } from "@/components/tasks/TasksAppViewContent";
import { ViewTabs, type TaskView } from "@/components/tasks/ViewTabs";
import { Button } from "@/components/ui/button";
import type { AreaDto, TagDto, TaskFilterState } from "@/lib/apiClient";
import type { CalendarState } from "@/lib/calendarUtils";
import { groupOverdueGoals } from "@/lib/goalGrouping";
import type { useGoalsDashboard } from "@/lib/hooks/useGoalsDashboard";
import type { useTaskActions } from "@/lib/hooks/useTaskActions";
import type { useTasks } from "@/lib/hooks/useTasks";

interface ListFiltersRowProps {
  filters: TaskFilterState;
  tags: TagDto[];
  searchRef: RefObject<HTMLInputElement | null>;
  selectionMode: boolean;
  showSelection: boolean;
  onFiltersChange: (filters: TaskFilterState) => void;
  onSelectionModeChange: (enabled: boolean) => void;
}

function ListFiltersRow({
  filters,
  tags,
  searchRef,
  selectionMode,
  showSelection,
  onFiltersChange,
  onSelectionModeChange,
}: ListFiltersRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <TaskFiltersPanel ref={searchRef} filters={filters} tags={tags} onChange={onFiltersChange} />
      {showSelection && (
        <Button
          type="button"
          size="sm"
          variant={selectionMode ? "default" : "outline"}
          onClick={() => onSelectionModeChange(!selectionMode)}
        >
          {selectionMode ? "Готово" : "Выбрать"}
        </Button>
      )}
    </div>
  );
}

export interface TasksAppBodyProps {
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
  quickAddRef: RefObject<HTMLInputElement | null>;
  searchRef: RefObject<HTMLInputElement | null>;
  selectionMode: boolean;
  onSelectionModeChange: (enabled: boolean) => void;
  selectedIds: Set<string>;
  onSelectedIdsChange: (ids: Set<string>) => void;
  onBulkDone: () => Promise<void>;
}

export function TasksAppBody(props: TasksAppBodyProps) {
  const {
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
    quickAddRef,
    searchRef,
    selectionMode,
    onSelectionModeChange,
    selectedIds,
    onSelectedIdsChange,
    onBulkDone,
  } = props;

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
      {view !== "goals" && view !== "time" && <QuickAdd ref={quickAddRef} onAdd={onQuickAdd} />}
      {view !== "today" && view !== "goals" && view !== "time" && (
        <ListFiltersRow
          filters={filters}
          tags={tags}
          searchRef={searchRef}
          selectionMode={selectionMode}
          onFiltersChange={onFiltersChange}
          onSelectionModeChange={onSelectionModeChange}
          showSelection={view === "list"}
        />
      )}
      {view === "list" && (
        <TaskBulkToolbar
          selectedIds={[...selectedIds]}
          tags={tags}
          onClear={() => onSelectedIdsChange(new Set())}
          onDone={onBulkDone}
        />
      )}
      <TasksAppViewContent
        view={view}
        tasks={tasks}
        areas={areas}
        isLoading={isLoading}
        calendar={calendar}
        filters={filters}
        dashboard={dashboard}
        actions={actions}
        onStatusChange={onStatusChange}
        onMoveToDay={onMoveToDay}
        onGoalsRefresh={onGoalsRefresh}
        onCalendarChange={onCalendarChange}
        activeTaskId={activeTaskId}
        activeStartedAt={activeStartedAt}
        onStartTimer={onStartTimer}
        onStopTimer={onStopTimer}
        selectionMode={selectionMode}
        selectedIds={selectedIds}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    </main>
  );
}
