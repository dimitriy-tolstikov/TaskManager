"use client";

import { useCallback, useState } from "react";

import { useDateTimePreferences } from "@/components/providers/DateTimePreferencesProvider";
import { SettingsScreen } from "@/components/settings/SettingsScreen";
import { TasksAppBody } from "@/components/tasks/TasksAppBody";
import { TasksAppOverlays } from "@/components/tasks/TasksAppOverlays";
import { TasksAppSidebars } from "@/components/tasks/TasksAppSidebars";
import { scopedFilters } from "@/components/tasks/tasksAppUtils";
import type { TaskView } from "@/components/tasks/ViewTabs";
import { listTags } from "@/lib/apiClient";
import { initialCalendarState, type CalendarState } from "@/lib/calendarUtils";
import { useActiveTimer } from "@/lib/hooks/useActiveTimer";
import { useAreas } from "@/lib/hooks/useAreas";
import { useGoalsDashboard } from "@/lib/hooks/useGoalsDashboard";
import { usePersistedTaskFilters } from "@/lib/hooks/usePersistedTaskFilters";
import { useTagList } from "@/lib/hooks/useTagList";
import { useTaskActions } from "@/lib/hooks/useTaskActions";
import { useTaskDialogLink } from "@/lib/hooks/useTaskDialogLink";
import { useTasks } from "@/lib/hooks/useTasks";
import { useTasksAppKeyboard } from "@/lib/hooks/useTasksAppKeyboard";
import type { TaskListUiPreferences } from "@/lib/taskListUiPreferences";

type TasksAppContentProps = {
  userEmail: string;
  initialTheme?: string;
  initialTaskListUi?: TaskListUiPreferences;
};

export function TasksAppContent({
  userEmail,
  initialTheme,
  initialTaskListUi,
}: TasksAppContentProps) {
  const { areas, refresh: refreshAreas } = useAreas();
  const { dashboard, refresh: refreshGoalsDashboard } = useGoalsDashboard();
  const [filters, setFilters] = usePersistedTaskFilters(initialTaskListUi);
  const [view, setView] = useState<TaskView>("list");
  const [calendar, setCalendar] = useState<CalendarState>(initialCalendarState);
  const { preferences } = useDateTimePreferences();
  const keyboard = useTasksAppKeyboard(view, setView);
  const taskFilters = scopedFilters(view, filters, calendar, preferences.weekStartsOn);
  const { tasks, isLoading, refresh: refreshTasks, setTasks } = useTasks(taskFilters);
  const dialog = useTaskDialogLink(tasks);
  const { tags, setTags } = useTagList();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const refreshData = useCallback(async () => {
    await Promise.all([refreshAreas(), refreshTasks(), refreshGoalsDashboard()]);
    setTags(await listTags());
  }, [refreshAreas, refreshTasks, refreshGoalsDashboard, setTags]);

  const { active, start, stop } = useActiveTimer();
  const handleStopTimer = useCallback(async () => {
    await stop();
    await refreshTasks();
  }, [stop, refreshTasks]);
  const { actions, onQuickAdd, onStatusChange, onMoveToDay } = useTaskActions({
    tasks,
    filters,
    setTasks,
    refreshData,
    onOpen: dialog.openTask,
  });

  const openSettings = useCallback(() => setSettingsOpen(true), []);

  return (
    <div className="flex">
      <TasksAppSidebars
        areas={areas}
        filters={filters}
        userEmail={userEmail}
        mobileSidebarOpen={mobileSidebarOpen}
        onMobileSidebarOpenChange={setMobileSidebarOpen}
        onFiltersChange={setFilters}
        onDataChanged={refreshData}
        onOpenSettings={openSettings}
      />
      {settingsOpen ? (
        <SettingsScreen onBack={() => setSettingsOpen(false)} />
      ) : (
        <TasksAppBody
          onOpenSidebar={() => setMobileSidebarOpen(true)}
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
      )}
      <TasksAppOverlays
        shortcutsOpen={keyboard.shortcutsOpen}
        onShortcutsOpenChange={keyboard.setShortcutsOpen}
        selectedTask={dialog.selectedTask}
        areas={areas}
        onCloseDialog={dialog.closeDialog}
        onChanged={refreshData}
        activeTaskId={active?.taskId ?? null}
        activeStartedAt={active?.startedAt ?? null}
        onStartTimer={start}
        onStopTimer={handleStopTimer}
      />
    </div>
  );
}
