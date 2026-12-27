import type { InAppNotification, InAppNotificationType } from "@prisma/client";

import { db } from "@/lib/db";
import { ValidationError } from "@/lib/errors";
import type { ListNotificationsQuery, MarkNotificationsReadInput } from "@/lib/validation/notifications";

export interface CreateInAppNotificationInput {
  type: InAppNotificationType;
  title: string;
  body: string;
  url?: string;
  taskId?: string;
  dedupKey?: string;
}

export type InAppNotificationDto = {
  id: string;
  type: InAppNotificationType;
  title: string;
  body: string;
  url: string | null;
  taskId: string | null;
  readAt: string | null;
  createdAt: string;
};

export function serializeInAppNotification(row: InAppNotification): InAppNotificationDto {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    url: row.url,
    taskId: row.taskId,
    readAt: row.readAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Creates a notification row. Returns null when dedupKey already exists for this user.
 */
export async function createInAppNotificationIfNew(
  userId: string,
  input: CreateInAppNotificationInput,
): Promise<InAppNotification | null> {
  if (input.dedupKey) {
    const existing = await db.inAppNotification.findUnique({
      where: { userId_dedupKey: { userId, dedupKey: input.dedupKey } },
    });
    if (existing) {
      return null;
    }
  }

  try {
    return await db.inAppNotification.create({
      data: {
        userId,
        type: input.type,
        title: input.title,
        body: input.body,
        url: input.url,
        taskId: input.taskId,
        dedupKey: input.dedupKey,
      },
    });
  } catch (error: unknown) {
    if (isUniqueViolation(error)) {
      return null;
    }
    throw error;
  }
}

export async function listInAppNotifications(
  userId: string,
  query: ListNotificationsQuery,
): Promise<{ items: InAppNotificationDto[]; nextCursor: string | null }> {
  const take = query.limit + 1;
  const rows = await db.inAppNotification.findMany({
    where: {
      userId,
      ...(query.unreadOnly ? { readAt: null } : {}),
    },
    orderBy: { createdAt: "desc" },
    take,
    ...(query.cursor
      ? {
          cursor: { id: query.cursor },
          skip: 1,
        }
      : {}),
  });

  const hasMore = rows.length > query.limit;
  const page = hasMore ? rows.slice(0, query.limit) : rows;
  return {
    items: page.map(serializeInAppNotification),
    nextCursor: hasMore ? page[page.length - 1]!.id : null,
  };
}

export async function countUnreadInAppNotifications(userId: string): Promise<number> {
  return db.inAppNotification.count({ where: { userId, readAt: null } });
}

export async function markInAppNotificationsRead(
  userId: string,
  input: MarkNotificationsReadInput,
): Promise<number> {
  const now = new Date();
  if (input.all) {
    const result = await db.inAppNotification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: now },
    });
    return result.count;
  }
  if (!input.ids?.length) {
    throw new ValidationError("Укажите ids или all: true");
  }
  const result = await db.inAppNotification.updateMany({
    where: { userId, id: { in: input.ids }, readAt: null },
    data: { readAt: now },
  });
  return result.count;
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  );
}