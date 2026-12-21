import type { PushSubscription } from "@prisma/client";

import { db } from "@/lib/db";
import { ConfigurationError } from "@/lib/errors";
import type { PushSubscribeInput } from "@/lib/validation/push";

function requireVapidKey(name: "VAPID_PUBLIC_KEY" | "VAPID_PRIVATE_KEY"): string {
  const key = process.env[name]?.trim();
  if (!key) {
    throw new ConfigurationError(
      `Push не настроен на сервере: задайте ${name} в .env (npx web-push generate-vapid-keys)`,
    );
  }
  return key;
}

export function getVapidPublicKey(): string {
  return requireVapidKey("VAPID_PUBLIC_KEY");
}

export function getVapidPrivateKey(): string {
  return requireVapidKey("VAPID_PRIVATE_KEY");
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
