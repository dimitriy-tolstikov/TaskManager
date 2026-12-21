import type { TaskPriority, TaskStatus } from "@prisma/client";

import type { TaskDto } from "@/lib/apiClient";
import type { TaskSortKey } from "@/lib/taskListPrefs";

export type { TaskSortKey } from "@/lib/taskListPrefs";
export { TASK_SORT_LABELS } from "@/lib/taskListPrefs";

const PRIORITY_RANK: Record<TaskPriority, number> = {
  HIGH: 0,
  MED: 1,
  LOW: 2,
};

function compareDue(a: TaskDto, b: TaskDto, direction: "asc" | "desc"): number {
  const aTime = a.dueAt ? new Date(a.dueAt).getTime() : Number.POSITIVE_INFINITY;
  const bTime = b.dueAt ? new Date(b.dueAt).getTime() : Number.POSITIVE_INFINITY;
  return direction === "asc" ? aTime - bTime : bTime - aTime;
}

function sortTasks(tasks: TaskDto[], sort: TaskSortKey): TaskDto[] {
  if (sort === "default") {
    return tasks;
  }
  const sorted = [...tasks];
  sorted.sort((a, b) => {
    switch (sort) {
      case "dueAsc":
        return compareDue(a, b, "asc");
      case "dueDesc":
        return compareDue(a, b, "desc");
      case "priorityDesc":
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      case "priorityAsc":
        return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
      case "titleAsc":
        return a.title.localeCompare(b.title, "ru");
      case "titleDesc":
        return b.title.localeCompare(a.title, "ru");
      case "createdDesc":
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case "createdAsc":
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      default:
        return 0;
    }
  });
  return sorted;
}

export function applyTaskListDisplay(
  tasks: TaskDto[],
  options: {
    hideCompleted?: boolean;
    statusFilter?: TaskStatus;
    sort?: TaskSortKey;
  },
): TaskDto[] {
  let result = tasks;
  if (options.hideCompleted && options.statusFilter === undefined) {
    result = result.filter((task) => task.status !== "DONE");
  }
  return sortTasks(result, options.sort ?? "default");
}
