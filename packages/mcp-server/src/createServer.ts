import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { directServiceBackend } from "./backend/direct.js";
import type { TaskManagerBackend } from "./backend/types.js";
import { registerResources } from "./resources/registerResources.js";
import { registerAreas } from "./tools/registerAreas.js";
import { registerGoals } from "./tools/registerGoals.js";
import { registerProjects } from "./tools/registerProjects.js";
import { registerReminders } from "./tools/registerReminders.js";
import { registerSubtasks } from "./tools/registerSubtasks.js";
import { registerTags } from "./tools/registerTags.js";
import { registerTasks } from "./tools/registerTasks.js";
import { registerTime } from "./tools/registerTime.js";

export function createTaskManagerMcpServer(
  backend: TaskManagerBackend = directServiceBackend,
): McpServer {
  const server = new McpServer({
    name: "taskmanager",
    version: "0.1.0",
  });

  registerAreas(server, backend);
  registerProjects(server, backend);
  registerTasks(server, backend);
  registerTags(server, backend);
  registerSubtasks(server, backend);
  registerGoals(server, backend);
  registerTime(server, backend);
  registerReminders(server, backend);
  registerResources(server, backend);

  return server;
}
