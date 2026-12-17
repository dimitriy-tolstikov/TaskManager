import type { WebhookEventName } from "@/lib/validation/webhooks";

export interface WebhookListItemDto {
  id: string;
  url: string;
  events: string[];
  enabled: boolean;
  createdAt: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Что-то пошло не так");
  }
  return response.json() as Promise<T>;
}

export const listWebhooks = () => request<WebhookListItemDto[]>("/api/webhooks");

export interface CreateWebhookPayload {
  url: string;
  secret?: string;
  events: WebhookEventName[];
  enabled?: boolean;
}

export const createWebhook = (payload: CreateWebhookPayload) =>
  request<WebhookListItemDto>("/api/webhooks", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const deleteWebhook = (id: string) =>
  request<{ ok: boolean }>(`/api/webhooks/${id}`, { method: "DELETE" });
