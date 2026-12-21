export type TaskSortKey =
  | "default"
  | "dueAsc"
  | "dueDesc"
  | "priorityDesc"
  | "priorityAsc"
  | "titleAsc"
  | "titleDesc"
  | "createdDesc"
  | "createdAsc";

export const TASK_SORT_LABELS: Record<TaskSortKey, string> = {
  default: "По умолчанию",
  dueAsc: "Срок: раньше",
  dueDesc: "Срок: позже",
  priorityDesc: "Приоритет: выше",
  priorityAsc: "Приоритет: ниже",
  titleAsc: "Название: А → Я",
  titleDesc: "Название: Я → А",
  createdDesc: "Создано: новые",
  createdAsc: "Создано: старые",
};
