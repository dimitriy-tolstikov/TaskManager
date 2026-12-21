import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { z } from "zod";

import { ValidationError } from "@/lib/errors";
import { jsonToolResult } from "@/lib/mcp/serialize";

import { checkRateLimit, deletesAllowed, withSession } from "../context/requestContext.js";
import { mapDomainError } from "../errors/mapDomainError.js";

const DELETE_TOOLS = new Set([
  "taskmanager_delete_area",
  "taskmanager_delete_project",
  "taskmanager_delete_task",
  "taskmanager_delete_subtask",
  "taskmanager_delete_goal",
  "taskmanager_delete_reminder",
]);

type ToolHandler<Input> = (ctx: { userId: string; input: Input }) => Promise<unknown>;

export function registerBackendTool<Input>(
  server: McpServer,
  name: string,
  config: {
    description: string;
    inputSchema: z.ZodType<Input>;
    /** When set, used for MCP tool listing (JSON Schema cannot include Zod dates). */
    mcpInputSchema?: z.ZodTypeAny;
  },
  handler: ToolHandler<Input>,
): void {
  const mcpInputSchema = config.mcpInputSchema ?? config.inputSchema;

  server.registerTool(
    name,
    {
      description: config.description,
      inputSchema: mcpInputSchema,
    },
    async (raw) => {
      try {
        if (DELETE_TOOLS.has(name) && !deletesAllowed()) {
          return mapDomainError(new ValidationError("Удаление отключено"));
        }
        const session = await withSession();
        checkRateLimit(session.userId, name);
        const input = config.inputSchema.parse(raw ?? {});
        const data = await handler({ userId: session.userId, input });
        return jsonToolResult(data);
      } catch (error) {
        return mapDomainError(error);
      }
    },
  );
}
