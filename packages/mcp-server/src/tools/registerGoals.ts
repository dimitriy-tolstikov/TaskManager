import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { createGoalSchema, updateGoalSchema } from "@/lib/validation/goals";

import { registerBackendTool } from "./toolRunner.js";
import type { TaskManagerBackend } from "../backend/types.js";

// eslint-disable-next-line max-lines-per-function -- registers each goal MCP tool
export function registerGoals(server: McpServer, backend: TaskManagerBackend): void {
  registerBackendTool(
    server,
    "taskmanager_list_goals",
    {
      description: "Список целей",
      inputSchema: z.object({}),
    },
    ({ userId }) => backend.listGoals(userId),
  );

  registerBackendTool(
    server,
    "taskmanager_create_goal",
    {
      description: "Создать цель",
      inputSchema: createGoalSchema,
    },
    ({ userId, input }) => backend.createGoal(userId, input),
  );

  registerBackendTool(
    server,
    "taskmanager_update_goal",
    {
      description: "Обновить цель",
      inputSchema: updateGoalSchema.extend({ id: z.string().min(1) }),
    },
    ({ userId, input }) => {
      const { id, ...body } = input;
      return backend.updateGoal(userId, id, body);
    },
  );

  registerBackendTool(
    server,
    "taskmanager_delete_goal",
    {
      description: "Удалить цель (destructive)",
      inputSchema: z.object({ id: z.string().min(1) }),
    },
    ({ userId, input }) => backend.deleteGoal(userId, input.id),
  );

  registerBackendTool(
    server,
    "taskmanager_goals_dashboard",
    {
      description: "Дашборд целей: текущие, сегодня, просроченные",
      inputSchema: z.object({}),
    },
    ({ userId }) => backend.goalsDashboard(userId),
  );

  registerBackendTool(
    server,
    "taskmanager_ack_goal_instance",
    {
      description: "Подтвердить просроченное окно цели",
      inputSchema: z.object({ instanceId: z.string().min(1) }),
    },
    ({ userId, input }) => backend.ackGoalInstance(userId, input.instanceId),
  );
}
