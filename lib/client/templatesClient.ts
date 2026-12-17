import { request } from "@/lib/client/request";

export const applyJobSearchTemplate = (projectId: string) =>
  request<{ count: number }>("/api/templates/apply", {
    method: "POST",
    body: JSON.stringify({ templateId: "job-search", projectId }),
  });
