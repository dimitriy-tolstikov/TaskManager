import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { createProjectSchema, updateProjectSchema } from "@/lib/validation/projects";

import { registerBackendTool } from "./toolRunner.js";
import type { TaskManagerBackend } from "../backend/types.js";

export function registerProjects(server: McpServer, backend: TaskManagerBackend): void {
  registerBackendTool(
    server,
    "taskmanager_list_projects",
    {
      description: "Список проектов; опционально areaId",
      inputSchema: z.object({ areaId: z.string().min(1).optional() }),
    },
    ({ userId, input }) => backend.listProjects(userId, input.areaId),
  );

  registerBackendTool(
    server,
    "taskmanager_create_project",
    {
      description: "Создать проект в направлении",
      inputSchema: createProjectSchema,
    },
    ({ userId, input }) => backend.createProject(userId, input),
  );

  registerBackendTool(
    server,
    "taskmanager_update_project",
    {
      description: "Обновить проект",
      inputSchema: updateProjectSchema.extend({ id: z.string().min(1) }),
    },
    ({ userId, input }) => {
      const { id, ...body } = input;
      return backend.updateProject(userId, id, body);
    },
  );

  registerBackendTool(
    server,
    "taskmanager_delete_project",
    {
      description: "Удалить проект (destructive)",
      inputSchema: z.object({ id: z.string().min(1) }),
    },
    ({ userId, input }) => backend.deleteProject(userId, input.id),
  );
}
