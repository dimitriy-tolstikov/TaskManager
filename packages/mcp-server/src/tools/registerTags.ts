import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { createTagSchema } from "@/lib/validation/tags";

import { registerBackendTool } from "./toolRunner.js";
import type { TaskManagerBackend } from "../backend/types.js";

export function registerTags(server: McpServer, backend: TaskManagerBackend): void {
  registerBackendTool(
    server,
    "taskmanager_list_tags",
    {
      description: "Список тегов пользователя",
      inputSchema: z.object({}),
    },
    ({ userId }) => backend.listTags(userId),
  );

  registerBackendTool(
    server,
    "taskmanager_create_tag",
    {
      description: "Создать тег (или вернуть существующий)",
      inputSchema: createTagSchema,
    },
    ({ userId, input }) => backend.createTag(userId, input),
  );
}
