import { z } from "zod";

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

export type ThemeInput = z.infer<typeof themeSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type DigestSettingsInput = z.infer<typeof digestSettingsSchema>;
