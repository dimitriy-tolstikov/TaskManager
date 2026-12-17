import { TaskStatus } from "@prisma/client";
import { z } from "zod";

const tagNameSchema = z.string().min(1).max(50);

export const bulkUpdateTasksSchema = z
  .object({
    taskIds: z.array(z.string().min(1)).min(1).max(200),
    status: z.enum(TaskStatus).optional(),
    addTag: tagNameSchema.optional(),
    shiftDueDays: z.literal(1).optional(),
  })
  .refine((data) => data.status ?? data.addTag ?? data.shiftDueDays, {
    message: "Укажите хотя бы одно действие",
  });

export type BulkUpdateTasksInput = z.infer<typeof bulkUpdateTasksSchema>;
