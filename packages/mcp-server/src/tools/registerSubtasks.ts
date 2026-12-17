import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { createSubtaskSchema, updateSubtaskSchema } from "@/lib/validation/subtasks";

import { registerBackendTool } from "./toolRunner.js";
import type { TaskManagerBackend } from "../backend/types.js";

export function registerSubtasks(server: McpServer, backend: TaskManagerBackend): void {
  registerBackendTool(
    server,
    "taskmanager_add_subtask",
    {
      description: "Добавить подзадачу к задаче",
      inputSchema: createSubtaskSchema.extend({ taskId: z.string().min(1) }),
    },
    ({ userId, input }) => {
      const { taskId, ...body } = input;
      return backend.addSubtask(userId, taskId, body);
    },
  );

  registerBackendTool(
    server,
    "taskmanager_update_subtask",
    {
      description: "Обновить подзадачу",
      inputSchema: updateSubtaskSchema.extend({ id: z.string().min(1) }),
    },
    ({ userId, input }) => {
      const { id, ...body } = input;
      return backend.updateSubtask(userId, id, body);
    },
  );

  registerBackendTool(
    server,
    "taskmanager_delete_subtask",
    {
      description: "Удалить подзадачу (destructive)",
      inputSchema: z.object({ id: z.string().min(1) }),
    },
    ({ userId, input }) => backend.deleteSubtask(userId, input.id),
  );
}
