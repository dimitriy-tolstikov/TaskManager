"use client";

import { TaskRow, type TaskActions } from "@/components/tasks/TaskRow";
import type { TaskDto } from "@/lib/apiClient";

interface TaskListProps extends TaskActions {
  tasks: TaskDto[];
  isLoading: boolean;
  activeTaskId?: string | null;
  activeStartedAt?: string | null;
  onStartTimer?: (taskId: string) => Promise<void>;
  onStopTimer?: () => Promise<void>;
  selectionMode?: boolean;
  selectedIds?: Set<string>;
  onSelectedIdsChange?: (ids: Set<string>) => void;
}

export function TaskList({
  tasks,
  isLoading,
  onToggle,
  togglePending,
  toggleServerSettled,
  toggleFailed,
  onToggleAnimationComplete,
  onOpen,
  onDelete,
  activeTaskId,
  activeStartedAt,
  onStartTimer,
  onStopTimer,
  selectionMode = false,
  selectedIds,
  onSelectedIdsChange,
}: TaskListProps) {
  if (isLoading) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Загрузка…</p>;
  }
  if (tasks.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Задач нет — добавьте первую через строку выше
      </p>
    );
  }

  function toggleSelected(taskId: string) {
    if (!selectedIds || !onSelectedIdsChange) {
      return;
    }
    const next = new Set(selectedIds);
    if (next.has(taskId)) {
      next.delete(taskId);
    } else {
      next.add(taskId);
    }
    onSelectedIdsChange(next);
  }

  return (
    <div className="space-y-2">
      {tasks.map((task) => (
        <TaskRow
          key={task.id}
          task={task}
          onToggle={onToggle}
          togglePending={togglePending}
          toggleServerSettled={toggleServerSettled}
          toggleFailed={toggleFailed}
          onToggleAnimationComplete={onToggleAnimationComplete}
          onOpen={onOpen}
          onDelete={onDelete}
          activeTaskId={activeTaskId ?? null}
          activeStartedAt={activeStartedAt ?? null}
          onStartTimer={onStartTimer}
          onStopTimer={onStopTimer}
          selection={
            selectionMode && selectedIds && onSelectedIdsChange
              ? {
                  selectionMode: true,
                  isSelected: selectedIds.has(task.id),
                  onSelectToggle: () => toggleSelected(task.id),
                }
              : undefined
          }
        />
      ))}
    </div>
  );
}
