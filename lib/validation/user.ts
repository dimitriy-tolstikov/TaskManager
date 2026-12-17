import { z } from "zod";

export const themeSchema = z.object({
  theme: z.enum(["light", "dark", "system"]),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Введите текущий пароль"),
  newPassword: z.string().min(8, "Новый пароль должен быть не короче 8 символов").max(100),
});

export type ThemeInput = z.infer<typeof themeSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
