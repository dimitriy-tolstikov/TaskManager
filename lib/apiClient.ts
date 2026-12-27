import type { TaskPriority, TaskStatus } from "@prisma/client";

import { request } from "@/lib/apiRequest";
import type { RecurrenceKind } from "@/lib/recurrence";
import type { TaskSortKey } from "@/lib/taskListPrefs";

export interface ProjectDto {
  id: string;
  areaId: string;
  name: string;
  archived: boolean;
}

export interface AreaDto {
  id: string;
  name: string;
  color: string;
  position: number;
  projects: ProjectDto[];
}

export interface SubtaskDto {
  id: string;
  taskId: string;
  title: string;
  done: boolean;
  position: number;
}

export interface ReminderDto {
  id: string;
  taskId: string;
  offsetMin: number;
  sentAt: string | null;
}

export interface TagDto {
  id: string;
  name: string;
}

export interface TaskDto {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueAt: string | null;
  estimateMin: number | null;
  invoiceId?: string | null;
  completedAt: string | null;
  createdAt: string;
  subtasks: SubtaskDto[];
  reminders: ReminderDto[];
  tags: { tag: TagDto }[];
  project: { id: string; name: string; areaId: string };
  recurrence: { id: string; rrule: string } | null;
}

export interface TaskFilterState {
  areaId?: string;
  projectId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  tag?: string;
  q?: string;
  overdue?: boolean;
  dueFrom?: string;
  dueTo?: string;
  /** Client-only: hide DONE tasks in the list view (not sent to the API). */
  hideCompleted?: boolean;
  /** Client-only: list sort (not sent to the API). */
  sort?: TaskSortKey;
}

export interface CreateTaskPayload {
  title: string;
  projectId?: string;
  areaId?: string;
  invoiceId?: string | null;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  projectId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueAt?: string | null;
  estimateMin?: number | null;
  invoiceId?: string | null;
  tags?: string[];
  recurrence?: RecurrenceKind;
}

export interface BillingInvoiceDto {
  id: string;
  label: string;
  sublabel?: string | null;
  status?: string | null;
  amount?: string | number | null;
  currency?: string | null;
}

export interface BillingInvoicePickerDto {
  items: BillingInvoiceDto[];
  total: number;
}

export function listBillingInvoices(params?: { q?: string; status?: string }) {
  const search = new URLSearchParams();
  if (params?.q) search.set("q", params.q);
  if (params?.status) search.set("status", params.status);
  const qs = search.toString();
  return request<BillingInvoicePickerDto>(
    `/api/integrations/billing-invoices${qs ? `?${qs}` : ""}`,
  );
}

export function buildTaskQuery(filters: TaskFilterState): string {
  const params = new URLSearchParams();
  if (filters.areaId) params.set("areaId", filters.areaId);
  if (filters.projectId) params.set("projectId", filters.projectId);
  if (filters.status) params.set("status", filters.status);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.tag) params.set("tag", filters.tag);
  if (filters.q) params.set("q", filters.q);
  if (filters.overdue) params.set("overdue", "true");
  if (filters.dueFrom) params.set("dueFrom", filters.dueFrom);
  if (filters.dueTo) params.set("dueTo", filters.dueTo);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export const listAreas = () => request<AreaDto[]>("/api/areas");

export const createArea = (input: { name: string; color?: string }) =>
  request<AreaDto>("/api/areas", { method: "POST", body: JSON.stringify(input) });

export const updateArea = (id: string, input: { name?: string; color?: string }) =>
  request<AreaDto>(`/api/areas/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteArea = (id: string) =>
  request<{ ok: boolean }>(`/api/areas/${id}`, { method: "DELETE" });

export const createProject = (input: { name: string; areaId: string }) =>
  request<ProjectDto>("/api/projects", { method: "POST", body: JSON.stringify(input) });

export const importData = (bundle: unknown, mode: "merge" | "replace") =>
  request<{ ok: boolean }>(`/api/import?mode=${mode}`, {
    method: "POST",
    body: JSON.stringify(bundle),
  });

export const updateProject = (id: string, input: { name?: string; archived?: boolean }) =>
  request<ProjectDto>(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteProject = (id: string) =>
  request<{ ok: boolean }>(`/api/projects/${id}`, { method: "DELETE" });

export const listTasks = (filters: TaskFilterState) =>
  request<TaskDto[]>(`/api/tasks${buildTaskQuery(filters)}`);

export const createTask = (input: CreateTaskPayload) =>
  request<TaskDto>("/api/tasks", { method: "POST", body: JSON.stringify(input) });

export const updateTask = (id: string, input: UpdateTaskPayload) =>
  request<TaskDto>(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteTask = (id: string) =>
  request<{ ok: boolean }>(`/api/tasks/${id}`, { method: "DELETE" });

export const addSubtask = (taskId: string, title: string) =>
  request<SubtaskDto>(`/api/tasks/${taskId}/subtasks`, {
    method: "POST",
    body: JSON.stringify({ title }),
  });

export const updateSubtask = (id: string, input: { title?: string; done?: boolean }) =>
  request<SubtaskDto>(`/api/subtasks/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteSubtask = (id: string) =>
  request<{ ok: boolean }>(`/api/subtasks/${id}`, { method: "DELETE" });

export const addReminder = (taskId: string, offsetMin: number) =>
  request<ReminderDto>(`/api/tasks/${taskId}/reminders`, {
    method: "POST",
    body: JSON.stringify({ offsetMin }),
  });

export const deleteReminder = (id: string) =>
  request<{ ok: boolean }>(`/api/reminders/${id}`, { method: "DELETE" });

export type InAppNotificationType =
  | "TASK_REMINDER"
  | "MORNING_DIGEST"
  | "GOAL_CLOSING"
  | "DEADLINE_APPROACHING"
  | "DEADLINE_SOON"
  | "DEADLINE_OVERDUE";

export interface InAppNotificationDto {
  id: string;
  type: InAppNotificationType;
  title: string;
  body: string;
  url: string | null;
  taskId: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsListDto {
  items: InAppNotificationDto[];
  nextCursor: string | null;
}

export const listNotifications = (params?: {
  limit?: number;
  cursor?: string;
  unreadOnly?: boolean;
}) => {
  const search = new URLSearchParams();
  if (params?.limit !== undefined) search.set("limit", String(params.limit));
  if (params?.cursor) search.set("cursor", params.cursor);
  if (params?.unreadOnly) search.set("unreadOnly", "true");
  const qs = search.toString();
  return request<NotificationsListDto>(`/api/notifications${qs ? `?${qs}` : ""}`);
};

export const getUnreadNotificationCount = () =>
  request<{ count: number }>("/api/notifications/unread-count");

export const markNotificationsRead = (input: { ids?: string[]; all?: boolean }) =>
  request<{ updated: number }>("/api/notifications/read", {
    method: "PATCH",
    body: JSON.stringify(input),
  });

export interface PushSubscribePayload {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export const getPushPublicKey = () => request<{ publicKey: string }>("/api/push/subscribe");

export const subscribePush = (input: PushSubscribePayload) =>
  request<{ id: string }>("/api/push/subscribe", { method: "POST", body: JSON.stringify(input) });

export const listTags = () => request<TagDto[]>("/api/tags");

export interface GoalTargetDto {
  id: string;
  requiredCount: number;
  areaId: string | null;
  projectId: string | null;
  area: { id: string; name: string } | null;
  project: { id: string; name: string } | null;
}

export interface GoalDto {
  id: string;
  name: string;
  startTime: number;
  endTime: number;
  daysOfWeek: number[];
  active: boolean;
  targets: GoalTargetDto[];
}

export interface GoalTargetInput {
  areaId?: string;
  projectId?: string;
  requiredCount: number;
}

export interface GoalPayload {
  name: string;
  startTime: number;
  endTime: number;
  daysOfWeek: number[];
  targets: GoalTargetInput[];
}

export interface GoalDashboardTargetDto {
  targetId: string;
  label: string;
  required: number;
  done: number;
}

export interface GoalDashboardEntryDto {
  instanceId: string;
  goalId: string;
  goalName: string;
  windowStart: string;
  windowEnd: string;
  targets: GoalDashboardTargetDto[];
}

export interface GoalsDashboardDto {
  current: GoalDashboardEntryDto[];
  upcomingToday: GoalDashboardEntryDto[];
  overdue: GoalDashboardEntryDto[];
}

export const listGoals = () => request<GoalDto[]>("/api/goals");

export const createGoal = (input: GoalPayload) =>
  request<GoalDto>("/api/goals", { method: "POST", body: JSON.stringify(input) });

export const updateGoal = (id: string, input: Partial<GoalPayload> & { active?: boolean }) =>
  request<GoalDto>(`/api/goals/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteGoal = (id: string) =>
  request<{ ok: boolean }>(`/api/goals/${id}`, { method: "DELETE" });

export const getGoalsDashboard = () => request<GoalsDashboardDto>("/api/goals/dashboard");

export const acknowledgeGoalInstance = (instanceId: string) =>
  request<{ ok: boolean }>(`/api/goals/instances/${instanceId}/ack`, { method: "POST" });

export {
  type ActiveTimeEntryDto,
  type TaskTimeSummaryDto,
  type TimeEntryDto,
  type TimeReportRowDto,
  addManualTime,
  getActiveTimer,
  getTaskTime,
  getTimeReport,
  startTimer,
  stopTimer,
} from "@/lib/apiClientTime";

export {
  type UserProfileDto,
  changePassword,
  getUserProfile,
  updateUserDateTimePreferences,
  updateUserDigest,
  updateUserTaskListUi,
  updateUserTheme,
} from "@/lib/apiClientUser";
