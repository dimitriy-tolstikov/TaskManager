import type { TaskView } from "@/components/tasks/ViewTabs";
import type { AreaDto, TaskFilterState } from "@/lib/apiClient";
import { calendarRangeFilters, type CalendarState } from "@/lib/calendarUtils";
import type { WeekStartsOn } from "@/lib/dateTimePreferences";

export function viewHeading(view: TaskView, areas: AreaDto[], filters: TaskFilterState): string {
  if (view === "goals") {
    return "Цели";
  }
  if (view === "time") {
    return "Отчёт по времени";
  }
  if (filters.projectId) {
    const area = areas.find((item) => item.id === filters.areaId);
    const project = area?.projects.find((item) => item.id === filters.projectId);
    return area && project ? `${area.name} / ${project.name}` : "Задачи";
  }
  if (filters.areaId) {
    return areas.find((item) => item.id === filters.areaId)?.name ?? "Задачи";
  }
  return "Все задачи";
}

export function scopedFilters(
  view: TaskView,
  filters: TaskFilterState,
  calendar: CalendarState,
  weekStartsOn: WeekStartsOn = 1,
): TaskFilterState {
  if (view === "today") {
    return { ...filters, status: undefined, overdue: undefined };
  }
  if (view === "calendar") {
    return { ...filters, ...calendarRangeFilters(calendar, weekStartsOn) };
  }
  return filters;
}
