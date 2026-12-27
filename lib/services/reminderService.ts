import type { Reminder } from "@prisma/client";

import { db } from "@/lib/db";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { logError } from "@/lib/logger";
import { isReminderDue } from "@/lib/reminderUtils";
import { deliverTaskReminder } from "@/lib/services/notificationDeliveryService";
import { getOwnedTask } from "@/lib/services/taskService";
import type { CreateReminderInput } from "@/lib/validation/reminders";

export type ReminderWithTaskOwner = Reminder & {
  task: {
    id: string;
    title: string;
    dueAt: Date | null;
    status: string;
    project: { area: { userId: string } };
  };
};

export async function listReminders(userId: string, taskId: string): Promise<Reminder[]> {
  const task = await getOwnedTask(userId, taskId);
  return db.reminder.findMany({
    where: { taskId: task.id },
    orderBy: { offsetMin: "asc" },
  });
}

export async function addReminder(
  userId: string,
  taskId: string,
  input: CreateReminderInput,
): Promise<Reminder> {
  const task = await getOwnedTask(userId, taskId);
  if (!task.dueAt) {
    throw new ValidationError("Сначала укажите срок у задачи");
  }
  const duplicate = await db.reminder.findFirst({
    where: { taskId: task.id, offsetMin: input.offsetMin },
  });
  if (duplicate) {
    throw new ValidationError("Такое напоминание уже есть");
  }
  return db.reminder.create({
    data: { taskId: task.id, offsetMin: input.offsetMin },
  });
}

export async function deleteReminder(userId: string, reminderId: string): Promise<void> {
  const reminder = await getOwnedReminder(userId, reminderId);
  await db.reminder.delete({ where: { id: reminder.id } });
}

export async function findRemindersToSend(now: Date): Promise<ReminderWithTaskOwner[]> {
  const candidates = await db.reminder.findMany({
    where: {
      sentAt: null,
      task: {
        dueAt: { not: null },
        status: { notIn: ["DONE", "CANCELLED"] },
      },
    },
    include: {
      task: {
        select: {
          id: true,
          title: true,
          dueAt: true,
          status: true,
          project: { select: { area: { select: { userId: true } } } },
        },
      },
    },
  });
  return candidates.filter((reminder) =>
    isReminderDue(reminder.task.dueAt, reminder.offsetMin, reminder.sentAt, now),
  );
}

export async function markReminderSent(reminderId: string, sentAt: Date): Promise<void> {
  await db.reminder.update({
    where: { id: reminderId },
    data: { sentAt },
  });
}

export async function processDueReminders(now: Date = new Date()): Promise<number> {
  const due = await findRemindersToSend(now);
  let sent = 0;
  for (const reminder of due) {
    const userId = reminder.task.project.area.userId;
    try {
      const { created } = await deliverTaskReminder(userId, reminder.task);
      if (created) {
        await markReminderSent(reminder.id, now);
      }
      sent += 1;
    } catch (error: unknown) {
      logError("reminder.push_failed", error, { reminderId: reminder.id });
    }
  }
  return sent;
}

async function getOwnedReminder(userId: string, reminderId: string): Promise<Reminder> {
  const reminder = await db.reminder.findFirst({
    where: { id: reminderId, task: { project: { area: { userId } } } },
  });
  if (!reminder) {
    throw new NotFoundError("Напоминание не найдено");
  }
  return reminder;
}
