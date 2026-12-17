import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { createAreaSchema, updateAreaSchema } from "@/lib/validation/areas";

import { registerBackendTool } from "./toolRunner.js";
import type { TaskManagerBackend } from "../backend/types.js";

export function registerAreas(server: McpServer, backend: TaskManagerBackend): void {
  registerBackendTool(
    server,
    "taskmanager_list_areas",
    {
      description: "Список направлений (areas) с проектами",
      inputSchema: z.object({}),
    },
    ({ userId }) => backend.listAreas(userId),
  );

  registerBackendTool(
    server,
    "taskmanager_create_area",
    {
      description: "Создать направление",
      inputSchema: createAreaSchema,
    },
    ({ userId, input }) => backend.createArea(userId, input),
  );

  registerBackendTool(
    server,
    "taskmanager_update_area",
    {
      description: "Обновить направление",
      inputSchema: updateAreaSchema.extend({ id: z.string().min(1) }),
    },
    ({ userId, input }) => {
      const { id, ...body } = input;
      return backend.updateArea(userId, id, body);
    },
  );

  registerBackendTool(
    server,
    "taskmanager_delete_area",
    {
      description: "Удалить направление (destructive)",
      inputSchema: z.object({ id: z.string().min(1) }),
    },
    ({ userId, input }) => backend.deleteArea(userId, input.id),
  );
}
