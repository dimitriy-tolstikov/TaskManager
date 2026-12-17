import { z } from "zod";

export const WEBHOOK_EVENT_NAMES = ["task.created", "task.updated"] as const;

export type WebhookEventName = (typeof WEBHOOK_EVENT_NAMES)[number];

export const createWebhookSchema = z.object({
  url: z.string().url().max(2048),
  secret: z.string().min(8).max(256).optional().or(z.literal("")),
  events: z.array(z.enum(WEBHOOK_EVENT_NAMES)).min(1),
  enabled: z.boolean().optional(),
});

export type CreateWebhookInput = z.infer<typeof createWebhookSchema>;
