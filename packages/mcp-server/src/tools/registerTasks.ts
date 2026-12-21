import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import {
  mcpCreateTaskSchema,
  mcpTaskFiltersSchema,
  mcpUpdateTaskSchema,
} from "@/lib/mcp/toolInputSchemas";
import { createTaskSchema, taskFiltersSchema, updateTaskSchema } from "@/lib/validation/tasks";

import { registerBackendTool } from "./toolRunner.js";
import type { TaskManagerBackend } from "../backend/types.js";

// eslint-disable-next-line max-lines-per-function -- one tool registration per task API surface
export function registerTasks(server: McpServer, backend: TaskManagerBackend): void {
  registerBackendTool(
    server,
    "taskmanager_list_tasks",
    {
      description: "Список задач с фильтрами (как GET /api/tasks); не более 200 записей",
      inputSchema: taskFiltersSchema,
      mcpInputSchema: mcpTaskFiltersSchema,
    },
    ({ userId, input }) => backend.listTasks(userId, input),
  );

  registerBackendTool(
    server,
    "taskmanager_get_task",
    {
      description: "Одна задача по id",
      inputSchema: z.object({ id: z.string().min(1) }),
    },
    ({ userId, input }) => backend.getTask(userId, input.id),
  );

  registerBackendTool(
    server,
    "taskmanager_create_task",
    {
      description: "Создать задачу (только title → inbox)",
      inputSchema: createTaskSchema,
      mcpInputSchema: mcpCreateTaskSchema,
    },
    ({ userId, input }) => backend.createTask(userId, input),
  );

  registerBackendTool(
    server,
    "taskmanager_update_task",
    {
      description: "Обновить задачу (статус, дедлайн, теги, recurrence)",
      inputSchema: updateTaskSchema.extend({ id: z.string().min(1) }),
      mcpInputSchema: mcpUpdateTaskSchema.extend({ id: z.string().min(1) }),
    },
    ({ userId, input }) => {
      const { id, ...body } = input;
      return backend.updateTask(userId, id, body);
    },
  );

  registerBackendTool(
    server,
    "taskmanager_delete_task",
    {
      description: "Удалить задачу (destructive)",
      inputSchema: z.object({ id: z.string().min(1) }),
    },
    ({ userId, input }) => backend.deleteTask(userId, input.id),
  );

  registerBackendTool(
    server,
    "taskmanager_search_tasks",
    {
      description: "Поиск задач по q и фильтрам",
      inputSchema: taskFiltersSchema,
      mcpInputSchema: mcpTaskFiltersSchema,
    },
    ({ userId, input }) => backend.listTasks(userId, input),
  );

  registerBackendTool(
    server,
    "taskmanager_complete_task",
    {
      description: "Отметить задачу выполненной (status DONE)",
      inputSchema: z.object({ id: z.string().min(1) }),
    },
    ({ userId, input }) => backend.updateTask(userId, input.id, { status: "DONE" }),
  );
}
