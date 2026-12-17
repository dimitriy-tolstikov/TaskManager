import type { TaskManagerBackend } from "./types.js";

/**
 * Remote HTTP API backend (mode D) — not wired yet; use DirectServiceBackend in the monorepo.
 */
export function createHttpApiBackend(baseUrl: string, bearerToken: string): TaskManagerBackend {
  void baseUrl;
  void bearerToken;
  throw new Error("HttpApiBackend is not implemented — use DirectServiceBackend with DATABASE_URL");
}
