import { request } from "@/lib/apiRequest";

export interface ActiveTimeEntryDto {
  id: string;
  taskId: string;
  userId: string;
  startedAt: string;
  endedAt: string | null;
  durationMin: number | null;
  task: {
    id: string;
    title: string;
    projectId: string;
    estimateMin: number | null;
  };
}

export interface TimeEntryDto {
  id: string;
  taskId: string;
  startedAt: string;
  endedAt: string | null;
  durationMin: number | null;
}

export interface TaskTimeSummaryDto {
  entries: TimeEntryDto[];
  totalMin: number;
  estimateMin: number | null;
}

export interface TimeReportRowDto {
  areaId: string;
  areaName: string;
  projectId: string;
  projectName: string;
  totalMin: number;
}

export const getActiveTimer = () => request<ActiveTimeEntryDto | null>("/api/time/active");

export const startTimer = (taskId: string) =>
  request<ActiveTimeEntryDto>("/api/time/active", {
    method: "POST",
    body: JSON.stringify({ taskId }),
  });

export const stopTimer = () => request<TimeEntryDto>("/api/time/active", { method: "DELETE" });

export const getTaskTime = (taskId: string) =>
  request<TaskTimeSummaryDto>(`/api/tasks/${taskId}/time`);

export const addManualTime = (taskId: string, durationMin: number) =>
  request<TimeEntryDto>(`/api/tasks/${taskId}/time`, {
    method: "POST",
    body: JSON.stringify({ durationMin }),
  });

export const getTimeReport = (from: string, to: string) => {
  const params = new URLSearchParams({ from, to });
  return request<TimeReportRowDto[]>(`/api/time/report?${params}`);
};
