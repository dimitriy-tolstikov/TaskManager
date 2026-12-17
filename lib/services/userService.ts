import bcrypt from "bcryptjs";

import { db } from "@/lib/db";
import { UnauthorizedError } from "@/lib/errors";
import { hashPassword } from "@/lib/services/authService";
import type { ChangePasswordInput, DigestSettingsInput, ThemeInput } from "@/lib/validation/user";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  theme: string;
  digestEnabled: boolean;
  digestHour: number;
}

const profileSelect = {
  id: true,
  email: true,
  name: true,
  theme: true,
  digestEnabled: true,
  digestHour: true,
} as const;

export function getUserProfile(userId: string): Promise<UserProfile | null> {
  return db.user.findUnique({
    where: { id: userId },
    select: profileSelect,
  });
}

export function updateUserTheme(userId: string, input: ThemeInput): Promise<UserProfile> {
  return db.user.update({
    where: { id: userId },
    data: { theme: input.theme },
    select: profileSelect,
  });
}

export function updateUserDigestSettings(
  userId: string,
  input: DigestSettingsInput,
): Promise<UserProfile> {
  return db.user.update({
    where: { id: userId },
    data: { digestEnabled: input.digestEnabled, digestHour: input.digestHour },
    select: profileSelect,
  });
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
