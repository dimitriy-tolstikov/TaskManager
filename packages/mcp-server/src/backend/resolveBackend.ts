import { directServiceBackend } from "./direct.js";
import { createHttpApiBackend } from "./http.js";
import type { TaskManagerBackend } from "./types.js";

export function resolveTaskManagerBackend(): TaskManagerBackend {
  const apiBase = process.env.TASKMANAGER_API_BASE_URL?.trim();
  if (apiBase) {
    const token = process.env.TASKMANAGER_BEARER_TOKEN?.trim();
    if (!token) {
      throw new Error("TASKMANAGER_BEARER_TOKEN is required when TASKMANAGER_API_BASE_URL is set");
    }
    return createHttpApiBackend(apiBase, token);
  }
  return directServiceBackend;
}
