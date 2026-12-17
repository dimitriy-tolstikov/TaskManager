"use client";

import { useMemo, useState } from "react";

import type { TaskDto } from "@/lib/apiClient";

export function useTaskDialogLink(tasks: TaskDto[]) {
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
  const effectiveId = selectedTaskId ?? deepLinkedTaskId;
  const selectedTask = tasks.find((task) => task.id === effectiveId) ?? null;

  function closeDialog() {
    if (deepLinkedTaskId) {
      setUrlTaskDismissed(true);
    }
    setSelectedTaskId(null);
  }

  return { selectedTask, openTask: (task: TaskDto) => setSelectedTaskId(task.id), closeDialog };
}
