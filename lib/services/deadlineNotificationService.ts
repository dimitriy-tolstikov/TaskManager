import { db } from "@/lib/db";
import { deliverDeadlineNotification } from "@/lib/services/notificationDeliveryService";

const APPROACHING_MS = 24 * 60 * 60_000;
const SOON_MS = 60 * 60_000;

type DeadlineTask = {
  id: string;
  title: string;
  dueAt: Date | null;
  project: { area: { userId: string } };
};

export async function processDeadlineNotifications(now: Date = new Date()): Promise<number> {
  const tasks = (await findTasksWithDeadlines()).filter(
    (task): task is DeadlineTask & { dueAt: Date } => task.dueAt !== null,
  );
  let sent = 0;
  const nowMs = now.getTime();

  for (const task of tasks) {
    const dueAt = task.dueAt;
    const dueMs = dueAt.getTime();
    const remaining = dueMs - nowMs;
    const userId = task.project.area.userId;

    if (remaining < 0) {
      const { created } = await deliverDeadlineNotification(userId, { ...task, dueAt }, "overdue");
      if (created) {
        sent += 1;
      }
      continue;
    }

    if (remaining <= SOON_MS) {
      const { created } = await deliverDeadlineNotification(userId, { ...task, dueAt }, "soon");
      if (created) {
        sent += 1;
      }
      continue;
    }

    if (remaining <= APPROACHING_MS) {
      const { created } = await deliverDeadlineNotification(
        userId,
        { ...task, dueAt },
        "approaching",
      );
      if (created) {
        sent += 1;
      }
    }
  }

  return sent;
}

function findTasksWithDeadlines(): Promise<DeadlineTask[]> {
  return db.task.findMany({
    where: {
      dueAt: { not: null },
      status: { notIn: ["DONE", "CANCELLED"] },
    },
    select: {
      id: true,
      title: true,
      dueAt: true,
      project: { select: { area: { select: { userId: true } } } },
    },
  });
}