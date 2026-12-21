import { TaskPriority, TaskStatus } from "@prisma/client";
import { z } from "zod";

import { TASK_SORT_LABELS } from "@/lib/taskListPrefs";

const taskSortKeys = Object.keys(TASK_SORT_LABELS) as [string, ...string[]];

export const themeSchema = z.object({
  theme: z.enum(["light", "dark", "system"]),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Введите текущий пароль"),
  newPassword: z.string().min(8, "Новый пароль должен быть не короче 8 символов").max(100),
});

export const digestSettingsSchema = z.object({
  digestEnabled: z.boolean(),
  digestHour: z.number().int().min(0).max(23),
});

export const dateTimePreferencesSchema = z.object({
  weekStartsOn: z.union([z.literal(0), z.literal(1)]),
  timeFormat: z.enum(["12", "24"]),
});

export type ThemeInput = z.infer<typeof themeSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type DigestSettingsInput = z.infer<typeof digestSettingsSchema>;
export type DateTimePreferencesInput = z.infer<typeof dateTimePreferencesSchema>;

export const taskListUiPreferencesSchema = z.object({
  hideCompleted: z.boolean().optional(),
  sort: z.enum(taskSortKeys).optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  tag: z.string().trim().min(1).optional(),
  overdue: z.boolean().optional(),
});

export type TaskListUiPreferencesInput = z.infer<typeof taskListUiPreferencesSchema>;
