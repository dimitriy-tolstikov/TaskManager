import {
  serializeActiveTimeEntry,
  serializeArea,
  serializeGoal,
  serializeGoalsDashboard,
  serializeProject,
  serializeReminder,
  serializeSubtask,
  serializeTag,
  serializeTask,
  serializeTaskTimeSummary,
  serializeTimeEntry,
} from "@/lib/mcp/serialize";
import { createArea, deleteArea, listAreas, updateArea } from "@/lib/services/areaService";
import { getDashboard } from "@/lib/services/goalDashboardService";
import {
  acknowledgeInstance,
  createGoal,
  deleteGoal,
  listGoals,
  updateGoal,
} from "@/lib/services/goalService";
import {
  createProject,
  deleteProject,
  listProjects,
  updateProject,
} from "@/lib/services/projectService";
import { addReminder, deleteReminder, listReminders } from "@/lib/services/reminderService";
import { addSubtask, deleteSubtask, updateSubtask } from "@/lib/services/subtaskService";
import { createTag, listTags } from "@/lib/services/tagService";
import { createTask, deleteTask, getTask, listTasks, updateTask } from "@/lib/services/taskService";
import {
  addManualEntry,
  findActiveTimer,
  listEntriesForTask,
  startTimer,
  stopTimer,
} from "@/lib/services/timeEntryService";

import type { TaskManagerBackend } from "./types.js";

const LIST_TASKS_CAP = 200;

export const directServiceBackend: TaskManagerBackend = {
  async listAreas(userId) {
    const rows = await listAreas(userId);
    return rows.map(serializeArea);
  },
  async createArea(userId, input) {
    const area = await createArea(userId, input);
    return serializeArea({ ...area, projects: [] });
  },
  async updateArea(userId, id, input) {
    const area = await updateArea(userId, id, input);
    return serializeArea({ ...area, projects: [] });
  },
  async deleteArea(userId, id) {
    await deleteArea(userId, id);
    return { ok: true };
  },

  async listProjects(userId, areaId) {
    const rows = await listProjects(userId, areaId);
    return rows.map(serializeProject);
  },
  async createProject(userId, input) {
    return serializeProject(await createProject(userId, input));
  },
  async updateProject(userId, id, input) {
    return serializeProject(await updateProject(userId, id, input));
  },
  async deleteProject(userId, id) {
    await deleteProject(userId, id);
    return { ok: true };
  },

  async listTasks(userId, filters) {
    const rows = await listTasks(userId, filters);
    return rows.slice(0, LIST_TASKS_CAP).map(serializeTask);
  },
  async getTask(userId, taskId) {
    return serializeTask(await getTask(userId, taskId));
  },
  async createTask(userId, input) {
    return serializeTask(await createTask(userId, input));
  },
  async updateTask(userId, taskId, input) {
    return serializeTask(await updateTask(userId, taskId, input));
  },
  async deleteTask(userId, taskId) {
    await deleteTask(userId, taskId);
    return { ok: true };
  },

  async listTags(userId) {
    return (await listTags(userId)).map(serializeTag);
  },
  async createTag(userId, input) {
    return serializeTag(await createTag(userId, input));
  },

  async addSubtask(userId, taskId, input) {
    return serializeSubtask(await addSubtask(userId, taskId, input));
  },
  async updateSubtask(userId, id, input) {
    return serializeSubtask(await updateSubtask(userId, id, input));
  },
  async deleteSubtask(userId, id) {
    await deleteSubtask(userId, id);
    return { ok: true };
  },

  async listGoals(userId) {
    return (await listGoals(userId)).map(serializeGoal);
  },
  async createGoal(userId, input) {
    return serializeGoal(await createGoal(userId, input));
  },
  async updateGoal(userId, id, input) {
    return serializeGoal(await updateGoal(userId, id, input));
  },
  async deleteGoal(userId, id) {
    await deleteGoal(userId, id);
    return { ok: true };
  },
  async goalsDashboard(userId) {
    return serializeGoalsDashboard(await getDashboard(userId));
  },
  async ackGoalInstance(userId, instanceId) {
    await acknowledgeInstance(userId, instanceId);
    return { ok: true };
  },

  async getActiveTimer(userId) {
    const active = await findActiveTimer(userId);
    return active ? serializeActiveTimeEntry(active) : null;
  },
  async startTimer(userId, taskId) {
    return serializeActiveTimeEntry(await startTimer(userId, taskId));
  },
  async stopTimer(userId) {
    return serializeTimeEntry(await stopTimer(userId));
  },
  async addManualTimeEntry(userId, taskId, input) {
    return serializeTimeEntry(await addManualEntry(userId, taskId, input));
  },
  async getTaskTime(userId, taskId) {
    return serializeTaskTimeSummary(await listEntriesForTask(userId, taskId));
  },

  async listReminders(userId, taskId) {
    return (await listReminders(userId, taskId)).map(serializeReminder);
  },
  async addReminder(userId, taskId, input) {
    return serializeReminder(await addReminder(userId, taskId, input));
  },
  async deleteReminder(userId, reminderId) {
    await deleteReminder(userId, reminderId);
    return { ok: true };
  },
};
