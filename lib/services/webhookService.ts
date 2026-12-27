import { createHmac } from "node:crypto";

import type { WebhookSubscription } from "@prisma/client";

import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { logError } from "@/lib/logger";
import { serializeTask } from "@/lib/mcp/serialize";
import type { TaskWithRelations } from "@/lib/services/taskInclude";
import type { CreateWebhookInput } from "@/lib/validation/webhooks";

const SIGNATURE_HEADER = "X-Webhook-Signature";

export interface WebhookListItem {
  id: string;
  url: string;
  events: string[];
  enabled: boolean;
  createdAt: string;
}

function toListItem(row: WebhookSubscription): WebhookListItem {
  return {
    id: row.id,
    url: row.url,
    events: row.events,
    enabled: row.enabled,
    createdAt: row.createdAt.toISOString(),
  };
}

export function listWebhooks(userId: string): Promise<WebhookListItem[]> {
  return db.webhookSubscription
    .findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    })
    .then((rows) => rows.map(toListItem));
}

export async function createWebhook(
  userId: string,
  input: CreateWebhookInput,
): Promise<WebhookListItem> {
  const secret = input.secret?.trim();
  const row = await db.webhookSubscription.create({
    data: {
      userId,
      url: input.url.trim(),
      secret: secret && secret.length > 0 ? secret : null,
      events: input.events,
      enabled: input.enabled ?? true,
    },
  });
  return toListItem(row);
}

export async function deleteWebhook(userId: string, id: string): Promise<void> {
  const row = await db.webhookSubscription.findFirst({ where: { id, userId } });
  if (!row) {
    throw new NotFoundError("Webhook не найден");
  }
  await db.webhookSubscription.delete({ where: { id: row.id } });
}

function signBody(secret: string, body: string): string {
  return `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
}

async function postWebhook(
  subscription: WebhookSubscription,
  event: string,
  payload: unknown,
): Promise<void> {
  const body = JSON.stringify({
    event,
    timestamp: new Date().toISOString(),
    data: payload,
  });
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "TaskManager-Webhooks/1.0",
  };
  if (subscription.secret) {
    headers[SIGNATURE_HEADER] = signBody(subscription.secret, body);
  }
  const response = await fetch(subscription.url, { method: "POST", headers, body });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
}

export function dispatchEvent(userId: string, event: string, payload: unknown): void {
  void (async () => {
    const subscriptions = await db.webhookSubscription.findMany({
      where: { userId, enabled: true, events: { has: event } },
    });
    await Promise.allSettled(
      subscriptions.map(async (subscription) => {
        try {
          await postWebhook(subscription, event, payload);
        } catch (error: unknown) {
          logError("webhook.delivery_failed", error, { subscriptionId: subscription.id, event });
        }
      }),
    );
  })().catch((error: unknown) => {
    logError("webhook.dispatch_failed", error, { userId, event });
  });
}

export function dispatchTaskEvent(
  userId: string,
  event: "task.created" | "task.updated",
  task: TaskWithRelations,
): void {
  try {
    dispatchEvent(userId, event, { task: serializeTask(task) });
  } catch (error: unknown) {
    logError("webhook.task_payload_failed", error, { event });
  }
}
