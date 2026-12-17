import { z } from "zod";

export const startTimerSchema = z.object({
  taskId: z.string().min(1),
});

export const manualTimeEntrySchema = z.object({
  durationMin: z.number().int().min(1).max(100_000),
  startedAt: z.coerce.date().optional(),
});

export const timeReportQuerySchema = z.object({
  from: z.coerce.date(),
  to: z.coerce.date(),
});

export type ManualTimeEntryInput = z.infer<typeof manualTimeEntrySchema>;
export type TimeReportQuery = z.infer<typeof timeReportQuerySchema>;
