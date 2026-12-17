import { buildTaskQuery } from "@/lib/apiClient";
import type {
  ActiveTimeEntryDto,
  AreaDto,
  GoalDto,
  GoalsDashboardDto,
  ProjectDto,
  ReminderDto,
  SubtaskDto,
  TagDto,
  TaskDto,
  TaskTimeSummaryDto,
  TimeEntryDto,
} from "@/lib/apiClient";
import { NotFoundError, UnauthorizedError, ValidationError } from "@/lib/errors";

import type { TaskManagerBackend } from "./types.js";

type JsonFetcher = <T>(path: string, init?: RequestInit) => Promise<T>;

function createJsonFetcher(baseUrl: string, bearerToken: string): JsonFetcher {
  const base = baseUrl.replace(/\/$/, "");
  return async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${base}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${bearerToken}`,
        ...(init?.headers ?? {}),
      },
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | T | null;
    if (!response.ok) {
      const message =
        body && typeof body === "object" && "error" in body && typeof body.error === "string"
          ? body.error
          : `HTTP ${response.status}`;
      if (response.status === 401) {
        throw new UnauthorizedError(message);
      }
      if (response.status === 404) {
        throw new NotFoundError(message);
      }
      if (response.status === 400 || response.status === 409) {
        throw new ValidationError(message);
      }
      throw new Error(message);
    }
    return body as T;
  };
}

const LIST_TASKS_CAP = 200;

// eslint-disable-next-line max-lines-per-function -- mirrors TaskManagerBackend REST surface
export function createHttpApiBackend(baseUrl: string, bearerToken: string): TaskManagerBackend {
  const api = createJsonFetcher(baseUrl, bearerToken);

  return {
    listAreas(userId) {
      void userId;
      return api<AreaDto[]>("/api/areas");
    },
    createArea(userId, input) {
      void userId;
      return api<AreaDto>("/api/areas", { method: "POST", body: JSON.stringify(input) });
    },
    updateArea(userId, id, input) {
      void userId;
      return api<AreaDto>(`/api/areas/${id}`, { method: "PATCH", body: JSON.stringify(input) });
    },
    deleteArea(userId, id) {
      void userId;
      return api<{ ok: boolean }>(`/api/areas/${id}`, { method: "DELETE" });
    },
    listProjects(userId, areaId) {
      void userId;
      const q = areaId ? `?areaId=${encodeURIComponent(areaId)}` : "";
      return api<ProjectDto[]>(`/api/projects${q}`);
    },
    createProject(userId, input) {
      void userId;
      return api<ProjectDto>("/api/projects", { method: "POST", body: JSON.stringify(input) });
    },
    updateProject(userId, id, input) {
      void userId;
      return api<ProjectDto>(`/api/projects/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      });
    },
    deleteProject(userId, id) {
      void userId;
      return api<{ ok: boolean }>(`/api/projects/${id}`, { method: "DELETE" });
    },
    async listTasks(userId, filters) {
      void userId;
      const items = await api<TaskDto[]>(
        `/api/tasks${buildTaskQuery({
          areaId: filters.areaId,
          projectId: filters.projectId,
          status: filters.status,
          priority: filters.priority,
          tag: filters.tag,
          q: filters.q,
          overdue: filters.overdue === "true" ? true : undefined,
          dueFrom: filters.dueFrom?.toISOString(),
          dueTo: filters.dueTo?.toISOString(),
        })}`,
      );
      return items.slice(0, LIST_TASKS_CAP);
    },
    getTask(userId, taskId) {
      void userId;
      return api<TaskDto>(`/api/tasks/${taskId}`);
    },
    createTask(userId, input) {
      void userId;
      return api<TaskDto>("/api/tasks", { method: "POST", body: JSON.stringify(input) });
    },
    updateTask(userId, taskId, input) {
      void userId;
      return api<TaskDto>(`/api/tasks/${taskId}`, { method: "PATCH", body: JSON.stringify(input) });
    },
    deleteTask(userId, taskId) {
      void userId;
      return api<{ ok: boolean }>(`/api/tasks/${taskId}`, { method: "DELETE" });
    },
    listTags(userId) {
      void userId;
      return api<TagDto[]>("/api/tags");
    },
    createTag(userId, input) {
      void userId;
      return api<TagDto>("/api/tags", { method: "POST", body: JSON.stringify(input) });
    },
    addSubtask(userId, taskId, input) {
      void userId;
      return api<SubtaskDto>(`/api/tasks/${taskId}/subtasks`, {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    updateSubtask(userId, id, input) {
      void userId;
      return api<SubtaskDto>(`/api/subtasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      });
    },
    deleteSubtask(userId, id) {
      void userId;
      return api<{ ok: boolean }>(`/api/subtasks/${id}`, { method: "DELETE" });
    },
    listGoals(userId) {
      void userId;
      return api<GoalDto[]>("/api/goals");
    },
    createGoal(userId, input) {
      void userId;
      return api<GoalDto>("/api/goals", { method: "POST", body: JSON.stringify(input) });
    },
    updateGoal(userId, id, input) {
      void userId;
      return api<GoalDto>(`/api/goals/${id}`, { method: "PATCH", body: JSON.stringify(input) });
    },
    deleteGoal(userId, id) {
      void userId;
      return api<{ ok: boolean }>(`/api/goals/${id}`, { method: "DELETE" });
    },
    goalsDashboard(userId) {
      void userId;
      return api<GoalsDashboardDto>("/api/goals/dashboard");
    },
    ackGoalInstance(userId, instanceId) {
      void userId;
      return api<{ ok: boolean }>(`/api/goals/instances/${instanceId}/ack`, { method: "POST" });
    },
    getActiveTimer(userId) {
      void userId;
      return api<ActiveTimeEntryDto | null>("/api/time/active");
    },
    startTimer(userId, taskId) {
      void userId;
      return api<ActiveTimeEntryDto>("/api/time/active", {
        method: "POST",
        body: JSON.stringify({ taskId }),
      });
    },
    stopTimer(userId) {
      void userId;
      return api<TimeEntryDto>("/api/time/active", { method: "DELETE" });
    },
    addManualTimeEntry(userId, taskId, input) {
      void userId;
      return api<TimeEntryDto>(`/api/tasks/${taskId}/time`, {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    getTaskTime(userId, taskId) {
      void userId;
      return api<TaskTimeSummaryDto>(`/api/tasks/${taskId}/time`);
    },
    listReminders(userId, taskId) {
      void userId;
      return api<ReminderDto[]>(`/api/tasks/${taskId}/reminders`);
    },
    addReminder(userId, taskId, input) {
      void userId;
      return api<ReminderDto>(`/api/tasks/${taskId}/reminders`, {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    deleteReminder(userId, reminderId) {
      void userId;
      return api<{ ok: boolean }>(`/api/reminders/${reminderId}`, { method: "DELETE" });
    },
  };
}
