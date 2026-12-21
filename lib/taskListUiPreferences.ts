import type { TaskPriority, TaskStatus } from "@prisma/client";

import type { TaskFilterState } from "@/lib/apiClient";
import type { TaskSortKey } from "@/lib/taskListPrefs";

/** Persisted per-user task list UI (not area/project scope or ephemeral search). */
export interface TaskListUiPreferences {
  hideCompleted?: boolean;
  sort?: TaskSortKey;
  status?: TaskStatus;
  priority?: TaskPriority;
  tag?: string;
  overdue?: boolean;
}

const TASK_SORT_KEYS = new Set<TaskSortKey>([
  "default",
  "dueAsc",
  "dueDesc",
  "priorityDesc",
  "priorityAsc",
  "titleAsc",
  "titleDesc",
  "createdDesc",
  "createdAsc",
]);

const TASK_STATUSES = new Set<TaskStatus>(["BACKLOG", "TODO", "IN_PROGRESS", "DONE", "CANCELLED"]);
const TASK_PRIORITIES = new Set<TaskPriority>(["LOW", "MED", "HIGH"]);

export function normalizeTaskListUiPreferences(
  input: Partial<TaskListUiPreferences> | Record<string, unknown> | null | undefined,
): TaskListUiPreferences {
  if (!input || typeof input !== "object") {
    return {};
  }
  const result: TaskListUiPreferences = {};
  if (input.hideCompleted === true) {
    result.hideCompleted = true;
  }
  if (typeof input.sort === "string" && TASK_SORT_KEYS.has(input.sort as TaskSortKey)) {
    const sort = input.sort as TaskSortKey;
    if (sort !== "default") {
      result.sort = sort;
    }
  }
  if (typeof input.status === "string" && TASK_STATUSES.has(input.status as TaskStatus)) {
    result.status = input.status as TaskStatus;
  }
  if (typeof input.priority === "string" && TASK_PRIORITIES.has(input.priority as TaskPriority)) {
    result.priority = input.priority as TaskPriority;
  }
  if (typeof input.tag === "string" && input.tag.trim()) {
    result.tag = input.tag.trim();
  }
  if (input.overdue === true) {
    result.overdue = true;
  }
  return result;
}

export function taskListUiToFilterState(prefs: TaskListUiPreferences): TaskFilterState {
  const normalized = normalizeTaskListUiPreferences(prefs);
  return {
    ...(normalized.hideCompleted ? { hideCompleted: true } : {}),
    ...(normalized.sort ? { sort: normalized.sort } : {}),
    ...(normalized.status ? { status: normalized.status } : {}),
    ...(normalized.priority ? { priority: normalized.priority } : {}),
    ...(normalized.tag ? { tag: normalized.tag } : {}),
    ...(normalized.overdue ? { overdue: true } : {}),
  };
}

export function pickPersistedTaskListUi(filters: TaskFilterState): TaskListUiPreferences {
  return normalizeTaskListUiPreferences({
    hideCompleted: filters.hideCompleted,
    sort: filters.sort,
    status: filters.status,
    priority: filters.priority,
    tag: filters.tag,
    overdue: filters.overdue,
  });
}
