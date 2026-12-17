"use client";

import { KeyboardShortcutsDialog } from "@/components/tasks/KeyboardShortcutsDialog";
import { TaskDialog } from "@/components/tasks/TaskDialog";
import type { AreaDto, TaskDto } from "@/lib/apiClient";

interface TasksAppOverlaysProps {
  shortcutsOpen: boolean;
  onShortcutsOpenChange: (open: boolean) => void;
  selectedTask: TaskDto | null;
  areas: AreaDto[];
  onCloseDialog: () => void;
  onChanged: () => Promise<void>;
  activeTaskId: string | null;
  activeStartedAt: string | null;
  onStartTimer: (taskId: string) => Promise<void>;
  onStopTimer: () => Promise<void>;
}

export function TasksAppOverlays({
  shortcutsOpen,
  onShortcutsOpenChange,
  selectedTask,
  areas,
  onCloseDialog,
  onChanged,
  activeTaskId,
  activeStartedAt,
  onStartTimer,
  onStopTimer,
}: TasksAppOverlaysProps) {
  return (
    <>
      <KeyboardShortcutsDialog open={shortcutsOpen} onOpenChange={onShortcutsOpenChange} />
      <TaskDialog
        task={selectedTask}
        areas={areas}
        onClose={onCloseDialog}
        onChanged={onChanged}
        activeTaskId={activeTaskId}
        activeStartedAt={activeStartedAt}
        onStartTimer={onStartTimer}
        onStopTimer={onStopTimer}
      />
    </>
  );
}
