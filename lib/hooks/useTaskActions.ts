"use client";

import type { TaskStatus } from "@prisma/client";
import type { Dispatch, SetStateAction } from "react";

import type { TaskActions } from "@/components/tasks/TaskRow";
import {
  createTask,
  deleteTask,
  updateTask,
  type TaskDto,
  type TaskFilterState,
} from "@/lib/apiClient";
import { moveToDay } from "@/lib/calendarUtils";
import { useConfirm } from "@/lib/hooks/useConfirm";
import { useTaskToggleActions } from "@/lib/hooks/useTaskToggleActions";

interface TaskActionsDeps {
  tasks: TaskDto[];
  filters: TaskFilterState;
  setTasks: Dispatch<SetStateAction<TaskDto[]>>;
  refreshData: () => Promise<void>;
  onOpen: (task: TaskDto) => void;
}

interface TaskViewActions {
  actions: TaskActions;
  onQuickAdd: (title: string) => Promise<void>;
  onStatusChange: (task: TaskDto, status: TaskStatus) => void;
  onMoveToDay: (task: TaskDto, day: Date) => void;
}

// Optimistic update; rolls back to the previous state on failure.
async function applyOptimistic(
  tasks: TaskDto[],
  setTasks: Dispatch<SetStateAction<TaskDto[]>>,
  taskId: string,
  patch: Partial<TaskDto>,
  update: () => Promise<unknown>,
) {
  setTasks(tasks.map((item) => (item.id === taskId ? { ...item, ...patch } : item)));
  try {
    await update();
  } catch (error) {
    setTasks(tasks);
    window.alert(error instanceof Error ? error.message : "Что-то пошло не так");
  }
}

/** Task mutations shared by the list/kanban/today/calendar views. */
export function useTaskActions({
  tasks,
  filters,
  setTasks,
  refreshData,
  onOpen,
}: TaskActionsDeps): TaskViewActions {
  const confirm = useConfirm();
  const toggle = useTaskToggleActions(setTasks);

  async function handleQuickAdd(title: string) {
    await createTask({ title, projectId: filters.projectId, areaId: filters.areaId });
    await refreshData();
  }

  async function handleDelete(task: TaskDto) {
    if (
      await confirm({
        message: `Удалить задачу «${task.title}»?`,
        destructive: true,
      })
    ) {
      await deleteTask(task.id);
      await refreshData();
    }
  }

  function handleStatusChange(task: TaskDto, status: TaskStatus) {
    void applyOptimistic(tasks, setTasks, task.id, { status }, () =>
      updateTask(task.id, { status }),
    );
  }

  function handleMoveToDay(task: TaskDto, day: Date) {
    const dueAt = moveToDay(task.dueAt, day);
    void applyOptimistic(tasks, setTasks, task.id, { dueAt }, () => updateTask(task.id, { dueAt }));
  }

  return {
    actions: {
      onToggle: toggle.onToggle,
      togglePending: toggle.togglePending,
      toggleServerSettled: toggle.toggleServerSettled,
      toggleFailed: toggle.toggleFailed,
      onToggleAnimationComplete: toggle.onToggleAnimationComplete,
      onOpen,
      onDelete: (task) => void handleDelete(task),
    },
    onQuickAdd: handleQuickAdd,
    onStatusChange: handleStatusChange,
    onMoveToDay: handleMoveToDay,
  };
}
