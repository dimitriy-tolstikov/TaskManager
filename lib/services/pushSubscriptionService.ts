import type { PushSubscription } from "@prisma/client";

import { db } from "@/lib/db";
import type { PushSubscribeInput } from "@/lib/validation/push";

export function getVapidPublicKey(): string {
  const key = process.env.VAPID_PUBLIC_KEY;
  if (!key) {
    throw new Error("VAPID_PUBLIC_KEY is not configured");
  }
  return key;
}

export function getVapidPrivateKey(): string {
  const key = process.env.VAPID_PRIVATE_KEY;
  if (!key) {
    throw new Error("VAPID_PRIVATE_KEY is not configured");
  }
  return key;
}

export function getVapidSubject(): string {
  return process.env.VAPID_SUBJECT ?? "mailto:admin@example.com";
}

export async function upsertPushSubscription(
  userId: string,
  input: PushSubscribeInput,
  userAgent: string,
): Promise<PushSubscription> {
  return db.pushSubscription.upsert({
    where: { endpoint: input.endpoint },
    create: {
      userId,
      endpoint: input.endpoint,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      userAgent,
    },
    update: {
      userId,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      userAgent,
    },
  });
}

export async function listPushSubscriptions(userId: string): Promise<PushSubscription[]> {
  return db.pushSubscription.findMany({ where: { userId } });
}

export async function deletePushSubscriptionByEndpoint(endpoint: string): Promise<void> {
  await db.pushSubscription.deleteMany({ where: { endpoint } });
}
