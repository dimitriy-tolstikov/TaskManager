import { request } from "@/lib/apiRequest";
import type { TaskListUiPreferences } from "@/lib/taskListUiPreferences";

export interface UserProfileDto {
  id: string;
  email: string;
  name: string;
  theme: string;
  digestEnabled: boolean;
  digestHour: number;
  weekStartsOn: 0 | 1;
  timeFormat: "12" | "24";
  taskListUiPreferences: TaskListUiPreferences;
}

export const getUserProfile = () => request<UserProfileDto>("/api/user/me");

export const updateUserTheme = (theme: "light" | "dark" | "system") =>
  request<UserProfileDto>("/api/user/theme", {
    method: "PATCH",
    body: JSON.stringify({ theme }),
  });

export const updateUserDigest = (input: { digestEnabled: boolean; digestHour: number }) =>
  request<UserProfileDto>("/api/user/digest", {
    method: "PATCH",
    body: JSON.stringify(input),
  });

export const updateUserDateTimePreferences = (input: {
  weekStartsOn: 0 | 1;
  timeFormat: "12" | "24";
}) =>
  request<UserProfileDto>("/api/user/datetime", {
    method: "PATCH",
    body: JSON.stringify(input),
  });

export const updateUserTaskListUi = (input: TaskListUiPreferences) =>
  request<UserProfileDto>("/api/user/task-list-ui", {
    method: "PATCH",
    body: JSON.stringify(input),
  });

export const changePassword = (currentPassword: string, newPassword: string) =>
  request<{ ok: boolean }>("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
