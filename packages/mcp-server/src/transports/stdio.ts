import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { createTaskManagerMcpServer } from "../createServer.js";

export async function runStdioTransport(): Promise<void> {
  const server = createTaskManagerMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
