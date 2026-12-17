import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { resolveTaskManagerBackend } from "../backend/resolveBackend.js";
import { createTaskManagerMcpServer } from "../createServer.js";

export async function runStdioTransport(): Promise<void> {
  const server = createTaskManagerMcpServer(resolveTaskManagerBackend());
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
