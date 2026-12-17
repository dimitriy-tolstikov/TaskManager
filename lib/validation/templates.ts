import { z } from "zod";

import { JOB_SEARCH_TEMPLATE_ID } from "@/lib/templates/jobSearch";

export const applyTemplateSchema = z.object({
  templateId: z.literal(JOB_SEARCH_TEMPLATE_ID),
  projectId: z.string().min(1),
});

export type ApplyTemplateInput = z.infer<typeof applyTemplateSchema>;
