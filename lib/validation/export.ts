import { z } from "zod";

const isoDateSchema = z.union([z.string().datetime(), z.string()]);

const subtaskSchema = z.object({
  id: z.string(),
  taskId: z.string(),
  title: z.string(),
  done: z.boolean(),
  position: z.number(),
});

const reminderSchema = z.object({
  id: z.string(),
  taskId: z.string(),
  offsetMin: z.number(),
  sentAt: isoDateSchema.nullable().optional(),
});

const recurrenceRuleSchema = z.object({
  id: z.string(),
  rrule: z.string(),
  nextRunAt: isoDateSchema.nullable().optional(),
});

const taskSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  title: z.string(),
  description: z.string().optional(),
  status: z.string(),
  priority: z.string(),
  dueAt: isoDateSchema.nullable().optional(),
  estimateMin: z.number().nullable().optional(),
  position: z.number().optional(),
  recurrenceId: z.string().nullable().optional(),
  invoiceId: z.string().nullable().optional(),
  createdAt: isoDateSchema.optional(),
  updatedAt: isoDateSchema.optional(),
  completedAt: isoDateSchema.nullable().optional(),
  subtasks: z.array(subtaskSchema).optional(),
  reminders: z.array(reminderSchema).optional(),
  tags: z
    .array(
      z.object({
        taskId: z.string().optional(),
        tagId: z.string().optional(),
        tag: z.object({ id: z.string(), name: z.string(), userId: z.string().optional() }),
      }),
    )
    .optional(),
});

const projectSchema = z.object({
  id: z.string(),
  areaId: z.string(),
  name: z.string(),
  archived: z.boolean().optional(),
  tasks: z.array(taskSchema).optional(),
});

const areaSchema = z.object({
  id: z.string(),
  userId: z.string().optional(),
  name: z.string(),
  color: z.string(),
  position: z.number(),
  projects: z.array(projectSchema).optional(),
});

const goalTargetSchema = z.object({
  id: z.string(),
  goalId: z.string(),
  areaId: z.string().nullable(),
  projectId: z.string().nullable(),
  requiredCount: z.number(),
});

const goalSchema = z.object({
  id: z.string(),
  userId: z.string().optional(),
  name: z.string(),
  startTime: z.number(),
  endTime: z.number(),
  daysOfWeek: z.array(z.number()),
  active: z.boolean(),
  targets: z.array(goalTargetSchema).optional(),
});

const timeEntrySchema = z.object({
  id: z.string(),
  taskId: z.string(),
  userId: z.string().optional(),
  startedAt: isoDateSchema,
  endedAt: isoDateSchema.nullable().optional(),
  durationMin: z.number().nullable().optional(),
});

export const exportBundleSchema = z.object({
  exportedAt: z.string(),
  user: z.object({
    email: z.string().email(),
    name: z.string(),
    theme: z.string(),
  }),
  areas: z.array(areaSchema),
  goals: z.array(goalSchema),
  recurrenceRules: z.array(recurrenceRuleSchema).optional(),
  timeEntries: z.array(timeEntrySchema).optional(),
});

export type ExportBundleInput = z.infer<typeof exportBundleSchema>;

export type ImportMode = "merge" | "replace";

export const importModeSchema = z.enum(["merge", "replace"]);
