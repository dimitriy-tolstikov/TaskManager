"use client";

import type { TaskStatus } from "@prisma/client";
import type { Dispatch, SetStateAction } from "react";
import { useCallback, useRef, useState } from "react";

import type { TaskDto } from "@/lib/apiClient";
import { runTaskToggleFlow } from "@/lib/taskToggleFlow";

export interface TaskToggleActionState {
  togglePending: Record<string, TaskStatus>;
  toggleServerSettled: Record<string, boolean>;
  toggleFailed: Record<string, boolean>;
  onToggle: (task: TaskDto) => void;
  onToggleAnimationComplete: (taskId: string) => void;
}

/** Checkbox toggle with stroke animation synced to the update API (incl. timeout). */
export function useTaskToggleActions(
  setTasks: Dispatch<SetStateAction<TaskDto[]>>,
): TaskToggleActionState {
  const [togglePending, setTogglePending] = useState<Record<string, TaskStatus>>({});
  const [toggleServerSettled, setToggleServerSettled] = useState<Record<string, boolean>>({});
  const [toggleFailed, setToggleFailed] = useState<Record<string, boolean>>({});
  const toggleInFlight = useRef(new Set<string>());
  const toggleAnimationWaiters = useRef(new Map<string, () => void>());

  function waitForToggleAnimation(taskId: string) {
    return new Promise<void>((resolve) => {
      toggleAnimationWaiters.current.set(taskId, resolve);
    });
  }

  function completeToggleAnimation(taskId: string) {
    const resolve = toggleAnimationWaiters.current.get(taskId);
    if (resolve) {
      toggleAnimationWaiters.current.delete(taskId);
      resolve();
    }
  }

  const handleToggle = useCallback(
    (task: TaskDto) =>
      runTaskToggleFlow(task, {
        setTasks,
        setTogglePending,
        setToggleServerSettled,
        setToggleFailed,
        toggleInFlight: toggleInFlight.current,
        waitForToggleAnimation,
        completeToggleAnimation,
      }),
    [setTasks],
  );

  return {
    togglePending,
    toggleServerSettled,
    toggleFailed,
    onToggle: (task) => void handleToggle(task),
    onToggleAnimationComplete: completeToggleAnimation,
  };
}
