"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

import { updateUserTaskListUi, type TaskFilterState } from "@/lib/apiClient";
import {
  pickPersistedTaskListUi,
  taskListUiToFilterState,
  type TaskListUiPreferences,
} from "@/lib/taskListUiPreferences";

const SAVE_DEBOUNCE_MS = 400;

export function usePersistedTaskFilters(
  initialPreferences?: TaskListUiPreferences,
): [TaskFilterState, Dispatch<SetStateAction<TaskFilterState>>] {
  const [filters, setFilters] = useState<TaskFilterState>(() =>
    taskListUiToFilterState(initialPreferences ?? {}),
  );
  const skipNextSave = useRef(true);

  useEffect(() => {
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    const payload = pickPersistedTaskListUi(filters);
    const timer = window.setTimeout(() => {
      void updateUserTaskListUi(payload).catch(() => undefined);
    }, SAVE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- persist individual filter fields, not `q`/scope
  }, [
    filters.hideCompleted,
    filters.sort,
    filters.status,
    filters.priority,
    filters.tag,
    filters.overdue,
  ]);

  return [filters, setFilters];
}
