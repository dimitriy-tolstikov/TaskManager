import { z } from "zod";

const offsetMinSchema = z
  .number()
  .int("Укажите целое число минут")
  .min(1, "Минимум 1 минута")
  .max(525_600, "Слишком большой интервал");

export const createReminderSchema = z.object({
  offsetMin: offsetMinSchema,
});

export type CreateReminderInput = z.infer<typeof createReminderSchema>;
