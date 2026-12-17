import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import type { TaskManagerBackend } from "../backend/types.js";

/** Read-only MCP resources (MCP-M2); handlers use the same backend as tools. */
export function registerResources(server: McpServer, backend: TaskManagerBackend): void {
  void server;
  void backend;
  // Reserved for taskmanager://hierarchy, tasks, goals/dashboard — see docs/plan-mcp-server.md
}
