import { z } from "zod";

export const pushSubscribeSchema = z.object({
  endpoint: z.string().url("Некорректный endpoint подписки"),
  keys: z.object({
    p256dh: z.string().min(1, "Отсутствует ключ p256dh"),
    auth: z.string().min(1, "Отсутствует ключ auth"),
  }),
});

export type PushSubscribeInput = z.infer<typeof pushSubscribeSchema>;

export const pushPayloadSchema = z.object({
  title: z.string(),
  body: z.string(),
  url: z.string().optional(),
});

export type PushPayload = z.infer<typeof pushPayloadSchema>;
