import type { Area, Project, Reminder, Subtask, Tag, TimeEntry } from "@prisma/client";

import type {
  ActiveTimeEntryDto,
  AreaDto,
  GoalDashboardEntryDto,
  GoalDto,
  GoalsDashboardDto,
  GoalTargetDto,
  ProjectDto,
  ReminderDto,
  SubtaskDto,
  TagDto,
  TaskDto,
  TaskTimeSummaryDto,
  TimeEntryDto,
} from "@/lib/apiClient";
import type { AreaWithProjects } from "@/lib/services/areaService";
import type { DashboardEntry, GoalsDashboard } from "@/lib/services/goalDashboardService";
import type { GoalWithTargets } from "@/lib/services/goalService";
import type { TaskWithRelations } from "@/lib/services/taskInclude";
import type { ActiveTimeEntry, TaskTimeSummary } from "@/lib/services/timeEntryService";

function iso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

export function serializeProject(project: Project): ProjectDto {
  return {
    id: project.id,
    areaId: project.areaId,
    name: project.name,
    archived: project.archived,
  };
}

export function serializeArea(area: AreaWithProjects | (Area & { projects?: Project[] })): AreaDto {
  const projects = "projects" in area && area.projects ? area.projects : [];
  return {
    id: area.id,
    name: area.name,
    color: area.color,
    position: area.position,
    projects: projects.map(serializeProject),
  };
}

export function serializeTag(tag: Tag): TagDto {
  return { id: tag.id, name: tag.name };
}

export function serializeReminder(reminder: Reminder): ReminderDto {
  return {
    id: reminder.id,
    taskId: reminder.taskId,
    offsetMin: reminder.offsetMin,
    sentAt: iso(reminder.sentAt),
  };
}

export function serializeTimeEntry(entry: TimeEntry): TimeEntryDto {
  return {
    id: entry.id,
    taskId: entry.taskId,
    startedAt: entry.startedAt.toISOString(),
    endedAt: iso(entry.endedAt),
    durationMin: entry.durationMin,
  };
}

export function serializeActiveTimeEntry(entry: ActiveTimeEntry): ActiveTimeEntryDto {
  return {
    id: entry.id,
    taskId: entry.taskId,
    userId: entry.userId,
    startedAt: entry.startedAt.toISOString(),
    endedAt: iso(entry.endedAt),
    durationMin: entry.durationMin,
    task: entry.task,
  };
}

export function serializeTaskTimeSummary(summary: TaskTimeSummary): TaskTimeSummaryDto {
  return {
    entries: summary.entries.map(serializeTimeEntry),
    totalMin: summary.totalMin,
    estimateMin: summary.estimateMin,
  };
}

export function serializeSubtask(subtask: Subtask): SubtaskDto {
  return {
    id: subtask.id,
    taskId: subtask.taskId,
    title: subtask.title,
    done: subtask.done,
    position: subtask.position,
  };
}

export function serializeTask(task: TaskWithRelations): TaskDto {
  return {
    id: task.id,
    projectId: task.projectId,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    dueAt: iso(task.dueAt),
    estimateMin: task.estimateMin,
    completedAt: iso(task.completedAt),
    createdAt: task.createdAt.toISOString(),
    subtasks: task.subtasks.map(serializeSubtask),
    reminders: task.reminders.map(serializeReminder),
    tags: task.tags.map((link) => ({ tag: serializeTag(link.tag) })),
    project: task.project,
    recurrence: task.recurrence,
  };
}

export function serializeGoalTarget(target: GoalWithTargets["targets"][number]): GoalTargetDto {
  return {
    id: target.id,
    requiredCount: target.requiredCount,
    areaId: target.areaId,
    projectId: target.projectId,
    area: target.area,
    project: target.project,
  };
}

export function serializeGoal(goal: GoalWithTargets): GoalDto {
  return {
    id: goal.id,
    name: goal.name,
    startTime: goal.startTime,
    endTime: goal.endTime,
    daysOfWeek: goal.daysOfWeek,
    active: goal.active,
    targets: goal.targets.map(serializeGoalTarget),
  };
}

function serializeDashboardEntry(entry: DashboardEntry): GoalDashboardEntryDto {
  return {
    instanceId: entry.instanceId,
    goalId: entry.goalId,
    goalName: entry.goalName,
    windowStart: entry.windowStart.toISOString(),
    windowEnd: entry.windowEnd.toISOString(),
    targets: entry.targets,
  };
}

export function serializeGoalsDashboard(dashboard: GoalsDashboard): GoalsDashboardDto {
  return {
    current: dashboard.current.map(serializeDashboardEntry),
    upcomingToday: dashboard.upcomingToday.map(serializeDashboardEntry),
    overdue: dashboard.overdue.map(serializeDashboardEntry),
  };
}

/** Plain JSON success payload for MCP tool responses. */
export function jsonToolResult(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}
