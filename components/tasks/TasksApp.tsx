"use client";

import { useCallback, useEffect, useState } from "react";

import { AppSidebar } from "@/components/layout/AppSidebar";
import { KeyboardShortcutsDialog } from "@/components/tasks/KeyboardShortcutsDialog";
import { TaskDialog } from "@/components/tasks/TaskDialog";
import { TasksAppBody } from "@/components/tasks/TasksAppBody";
import { scopedFilters } from "@/components/tasks/tasksAppUtils";
import type { TaskView } from "@/components/tasks/ViewTabs";
import { listTags, type TagDto, type TaskFilterState } from "@/lib/apiClient";
import { initialCalendarState, type CalendarState } from "@/lib/calendarUtils";
import { useActiveTimer } from "@/lib/hooks/useActiveTimer";
import { useAreas } from "@/lib/hooks/useAreas";
import { useGoalsDashboard } from "@/lib/hooks/useGoalsDashboard";
import { useTaskActions } from "@/lib/hooks/useTaskActions";
import { useTaskDialogLink } from "@/lib/hooks/useTaskDialogLink";
import { useTasks } from "@/lib/hooks/useTasks";
import { useTasksAppKeyboard } from "@/lib/hooks/useTasksAppKeyboard";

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
  const keyboard = useTasksAppKeyboard(view, setView);
  const taskFilters = scopedFilters(view, filters, calendar);
  const { tasks, isLoading, refresh: refreshTasks, setTasks } = useTasks(taskFilters);
  const dialog = useTaskDialogLink(tasks);
  const [tags, setTags] = useState<TagDto[]>([]);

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
    onOpen: dialog.openTask,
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
        quickAddRef={keyboard.quickAddRef}
        searchRef={keyboard.searchRef}
        selectionMode={keyboard.selectionMode}
        onSelectionModeChange={keyboard.setSelectionEnabled}
        selectedIds={keyboard.selectedIds}
        onSelectedIdsChange={keyboard.setSelectedIds}
        onBulkDone={refreshTasks}
      />
      <KeyboardShortcutsDialog
        open={keyboard.shortcutsOpen}
        onOpenChange={keyboard.setShortcutsOpen}
      />
      <TaskDialog
        task={dialog.selectedTask}
        areas={areas}
        onClose={dialog.closeDialog}
        onChanged={refreshData}
        activeTaskId={active?.taskId ?? null}
        activeStartedAt={active?.startedAt ?? null}
        onStartTimer={start}
        onStopTimer={handleStopTimer}
      />
    </div>
  );
}
