import webpush from "web-push";

import { logError } from "@/lib/logger";
import {
  deletePushSubscriptionByEndpoint,
  getVapidPrivateKey,
  getVapidPublicKey,
  getVapidSubject,
  listPushSubscriptions,
} from "@/lib/services/pushSubscriptionService";
import type { PushPayload } from "@/lib/validation/push";

let isConfigured = false;

function ensureWebPushConfigured(): void {
  if (isConfigured) {
    return;
  }
  webpush.setVapidDetails(getVapidSubject(), getVapidPublicKey(), getVapidPrivateKey());
  isConfigured = true;
}

export async function sendPushToUser(userId: string, payload: PushPayload): Promise<void> {
  ensureWebPushConfigured();
  const subscriptions = await listPushSubscriptions(userId);
  const body = JSON.stringify(payload);
  await Promise.all(subscriptions.map((sub) => sendOne(sub, body)));
}

async function sendOne(
  subscription: { endpoint: string; p256dh: string; auth: string },
  body: string,
): Promise<void> {
  try {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      },
      body,
    );
  } catch (error: unknown) {
    if (isGoneError(error)) {
      await deletePushSubscriptionByEndpoint(subscription.endpoint);
      return;
    }
    logError("webpush.send_failed", error, { statusCode: statusCodeOf(error) });
  }
}

function statusCodeOf(error: unknown): number | undefined {
  return typeof error === "object" && error !== null && "statusCode" in error
    ? (error as { statusCode: number }).statusCode
    : undefined;
}

function isGoneError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    (error as { statusCode: number }).statusCode === 410
  );
}

export async function sendTaskReminderPush(
  userId: string,
  task: { id: string; title: string },
): Promise<void> {
  await sendPushToUser(userId, {
    title: "Напоминание о задаче",
    body: task.title,
    url: `/?task=${task.id}`,
  });
}

export async function sendGoalClosingPush(userId: string, goalName: string): Promise<void> {
  await sendPushToUser(userId, {
    title: "Цель скоро завершится",
    body: `Осталось 15 минут: «${goalName}»`,
    url: "/?view=today",
  });
}
