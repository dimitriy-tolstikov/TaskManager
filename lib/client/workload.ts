import { request } from "@/lib/client/request";

export interface WorkloadAreaHoursDto {
  areaId: string;
  areaName: string;
  totalMin: number;
}

export interface WorkloadGoalProgressDto {
  instanceId: string;
  goalName: string;
  done: number;
  required: number;
}

export interface WorkloadDashboardDto {
  hoursByArea: WorkloadAreaHoursDto[];
  overdueTaskCount: number;
  activeGoals: WorkloadGoalProgressDto[];
}

export const getWorkloadDashboard = () => request<WorkloadDashboardDto>("/api/dashboard/workload");
