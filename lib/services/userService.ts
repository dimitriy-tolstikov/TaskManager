import type { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

import { db } from "@/lib/db";
import { UnauthorizedError } from "@/lib/errors";
import { hashPassword } from "@/lib/services/authService";
import {
  normalizeTaskListUiPreferences,
  type TaskListUiPreferences,
} from "@/lib/taskListUiPreferences";
import type {
  ChangePasswordInput,
  DateTimePreferencesInput,
  DigestSettingsInput,
  TaskListUiPreferencesInput,
  ThemeInput,
} from "@/lib/validation/user";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  theme: string;
  digestEnabled: boolean;
  digestHour: number;
  weekStartsOn: number;
  timeFormat: string;
  taskListUiPreferences: TaskListUiPreferences;
}

const profileSelect = {
  id: true,
  email: true,
  name: true,
  theme: true,
  digestEnabled: true,
  digestHour: true,
  weekStartsOn: true,
  timeFormat: true,
  taskListUiPreferences: true,
} as const;

function mapUserProfile(row: {
  id: string;
  email: string;
  name: string;
  theme: string;
  digestEnabled: boolean;
  digestHour: number;
  weekStartsOn: number;
  timeFormat: string;
  taskListUiPreferences: Prisma.JsonValue;
}): UserProfile {
  return {
    ...row,
    taskListUiPreferences: normalizeTaskListUiPreferences(
      row.taskListUiPreferences as Record<string, unknown>,
    ),
  };
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const row = await db.user.findUnique({
    where: { id: userId },
    select: profileSelect,
  });
  return row ? mapUserProfile(row) : null;
}

export async function updateUserTheme(userId: string, input: ThemeInput): Promise<UserProfile> {
  return mapUserProfile(
    await db.user.update({
      where: { id: userId },
      data: { theme: input.theme },
      select: profileSelect,
    }),
  );
}

export async function updateUserDigestSettings(
  userId: string,
  input: DigestSettingsInput,
): Promise<UserProfile> {
  return mapUserProfile(
    await db.user.update({
      where: { id: userId },
      data: { digestEnabled: input.digestEnabled, digestHour: input.digestHour },
      select: profileSelect,
    }),
  );
}

export async function updateUserDateTimePreferences(
  userId: string,
  input: DateTimePreferencesInput,
): Promise<UserProfile> {
  return mapUserProfile(
    await db.user.update({
      where: { id: userId },
      data: { weekStartsOn: input.weekStartsOn, timeFormat: input.timeFormat },
      select: profileSelect,
    }),
  );
}

export async function updateUserTaskListUiPreferences(
  userId: string,
  input: TaskListUiPreferencesInput,
): Promise<UserProfile> {
  const taskListUiPreferences = normalizeTaskListUiPreferences(input);
  return mapUserProfile(
    await db.user.update({
      where: { id: userId },
      data: { taskListUiPreferences: taskListUiPreferences as Prisma.InputJsonValue },
      select: profileSelect,
    }),
  );
}

export async function changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new UnauthorizedError("Пользователь не найден");
  }
  const isValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!isValid) {
    throw new UnauthorizedError("Неверный текущий пароль");
  }
  const passwordHash = await hashPassword(input.newPassword);
  await db.user.update({ where: { id: user.id }, data: { passwordHash } });
}
