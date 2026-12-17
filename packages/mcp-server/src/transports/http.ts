import { resolveTaskManagerBackend } from "../backend/resolveBackend.js";
import { createTaskManagerMcpServer } from "../createServer.js";

const DEFAULT_PORT = 3100;

/**
 * Streamable HTTP transport skeleton (MCP-M3).
 * Full Node HTTP wiring + Bearer per request to be completed with docker-compose sidecar.
 */
export async function runHttpTransport(): Promise<void> {
  const port = Number(process.env.MCP_HTTP_PORT ?? DEFAULT_PORT);
  const host = process.env.MCP_HTTP_HOST ?? "127.0.0.1";
  const server = createTaskManagerMcpServer(resolveTaskManagerBackend());

  console.warn(
    `[taskmanager-mcp] HTTP transport on ${host}:${port} is a skeleton — use stdio for local Cursor.`,
  );

  // Placeholder: keeps process alive until Streamable HTTP is wired to an HTTP server.
  void server;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 100);
    timer.unref();
  });
}
