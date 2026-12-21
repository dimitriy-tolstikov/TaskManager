import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { mcpManualTimeEntrySchema } from "@/lib/mcp/toolInputSchemas";
import { manualTimeEntrySchema, startTimerSchema } from "@/lib/validation/time";

import { registerBackendTool } from "./toolRunner.js";
import type { TaskManagerBackend } from "../backend/types.js";

// eslint-disable-next-line max-lines-per-function -- registers each time-tracking MCP tool
export function registerTime(server: McpServer, backend: TaskManagerBackend): void {
  registerBackendTool(
    server,
    "taskmanager_get_active_timer",
    {
      description: "Текущий активный таймер или null",
      inputSchema: z.object({}),
    },
    ({ userId }) => backend.getActiveTimer(userId),
  );

  registerBackendTool(
    server,
    "taskmanager_start_timer",
    {
      description: "Запустить таймер на задаче (остановите предыдущий, если был)",
      inputSchema: startTimerSchema,
    },
    ({ userId, input }) => backend.startTimer(userId, input.taskId),
  );

  registerBackendTool(
    server,
    "taskmanager_stop_timer",
    {
      description: "Остановить активный таймер",
      inputSchema: z.object({}),
    },
    ({ userId }) => backend.stopTimer(userId),
  );

  registerBackendTool(
    server,
    "taskmanager_add_time_entry",
    {
      description: "Добавить ручную запись времени к задаче",
      inputSchema: manualTimeEntrySchema.extend({ taskId: z.string().min(1) }),
      mcpInputSchema: mcpManualTimeEntrySchema.extend({ taskId: z.string().min(1) }),
    },
    ({ userId, input }) => {
      const { taskId, ...body } = input;
      return backend.addManualTimeEntry(userId, taskId, body);
    },
  );

  registerBackendTool(
    server,
    "taskmanager_get_task_time",
    {
      description: "Список записей времени по задаче и суммарные минуты",
      inputSchema: z.object({ taskId: z.string().min(1) }),
    },
    ({ userId, input }) => backend.getTaskTime(userId, input.taskId),
  );
}
