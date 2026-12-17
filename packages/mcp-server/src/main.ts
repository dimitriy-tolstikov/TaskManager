import { runHttpTransport } from "./transports/http.js";
import { runStdioTransport } from "./transports/stdio.js";

async function main(): Promise<void> {
  const mode = (process.env.TASKMANAGER_MCP_TRANSPORT ?? "stdio").toLowerCase();
  if (mode === "http") {
    await runHttpTransport();
    return;
  }
  await runStdioTransport();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
