import type { TaskStatus } from "@prisma/client";

import { request } from "@/lib/client/request";

export interface BulkUpdateTasksPayload {
  taskIds: string[];
  status?: TaskStatus;
  addTag?: string;
  shiftDueDays?: 1;
}

export const bulkUpdateTasks = (input: BulkUpdateTasksPayload) =>
  request<{ updated: number }>("/api/tasks/bulk", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
