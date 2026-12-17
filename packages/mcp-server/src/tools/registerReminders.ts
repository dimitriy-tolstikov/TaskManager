import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { createReminderSchema } from "@/lib/validation/reminders";

import { registerBackendTool } from "./toolRunner.js";
import type { TaskManagerBackend } from "../backend/types.js";

export function registerReminders(server: McpServer, backend: TaskManagerBackend): void {
  registerBackendTool(
    server,
    "taskmanager_list_reminders",
    {
      description: "Напоминания задачи (нужен срок dueAt для новых)",
      inputSchema: z.object({ taskId: z.string().min(1) }),
    },
    ({ userId, input }) => backend.listReminders(userId, input.taskId),
  );

  registerBackendTool(
    server,
    "taskmanager_add_reminder",
    {
      description: "Добавить напоминание: за offsetMin минут до срока задачи",
      inputSchema: createReminderSchema.extend({ taskId: z.string().min(1) }),
    },
    ({ userId, input }) => {
      const { taskId, ...body } = input;
      return backend.addReminder(userId, taskId, body);
    },
  );

  registerBackendTool(
    server,
    "taskmanager_delete_reminder",
    {
      description: "Удалить напоминание (destructive)",
      inputSchema: z.object({ id: z.string().min(1) }),
    },
    ({ userId, input }) => backend.deleteReminder(userId, input.id),
  );
}
