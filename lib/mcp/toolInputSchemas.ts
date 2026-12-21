import { z } from "zod";

import { createTaskSchema, taskFiltersSchema, updateTaskSchema } from "@/lib/validation/tasks";
import { manualTimeEntrySchema } from "@/lib/validation/time";

/** MCP lists tools as JSON Schema; Zod `date()` / `coerce.date()` cannot be converted. */
const mcpDateTime = z.string().describe("ISO 8601 date or date-time");
const mcpDateTimeOptional = mcpDateTime.optional();
const mcpDateTimeNullish = mcpDateTime.nullish();

export const mcpCreateTaskSchema = createTaskSchema
  .omit({ dueAt: true })
  .extend({ dueAt: mcpDateTimeNullish });

export const mcpUpdateTaskSchema = updateTaskSchema
  .omit({ dueAt: true })
  .extend({ dueAt: mcpDateTimeNullish });

export const mcpTaskFiltersSchema = taskFiltersSchema.omit({ dueFrom: true, dueTo: true }).extend({
  dueFrom: mcpDateTimeOptional,
  dueTo: mcpDateTimeOptional,
});

export const mcpManualTimeEntrySchema = manualTimeEntrySchema
  .omit({ startedAt: true })
  .extend({ startedAt: mcpDateTimeOptional });
