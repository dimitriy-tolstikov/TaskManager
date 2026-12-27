import type { Prisma } from "@prisma/client";

import { assertTaskPayable } from "@/lib/billingGate";
import { db } from "@/lib/db";
import { ValidationError } from "@/lib/errors";
import {
  assertUserOwnsProject,
  assertUserOwnsTask,
  parseImportDate,
} from "@/lib/services/importServiceUtils";
import type { ExportBundleInput, ImportMode } from "@/lib/validation/export";

type BundleTask = NonNullable<
  NonNullable<NonNullable<ExportBundleInput["areas"][number]["projects"]>[number]["tasks"]>[number]
>;
type BundleProject = NonNullable<ExportBundleInput["areas"][number]["projects"]>[number];
type BundleArea = ExportBundleInput["areas"][number];

async function assertAreaMergeAllowed(userId: string, areaId: string, mode: ImportMode) {
  if (mode !== "merge") {
    return;
  }
  const existing = await db.area.findUnique({ where: { id: areaId } });
  if (existing && existing.userId !== userId) {
    throw new ValidationError(`Направление ${areaId} не принадлежит вам`);
  }
}

async function assertProjectMergeAllowed(userId: string, projectId: string, mode: ImportMode) {
  if (mode !== "merge") {
    return;
  }
  const existing = await db.project.findUnique({ where: { id: projectId } });
  if (existing) {
    await assertUserOwnsProject(userId, projectId);
  }
}

async function assertTaskMergeAllowed(userId: string, taskId: string, mode: ImportMode) {
  if (mode !== "merge") {
    return;
  }
  const existing = await db.task.findUnique({ where: { id: taskId } });
  if (existing) {
    await assertUserOwnsTask(userId, taskId);
  }
}

async function replaceTaskChildren(userId: string, task: BundleTask): Promise<void> {
  await db.subtask.deleteMany({ where: { taskId: task.id } });
  for (const subtask of task.subtasks ?? []) {
    await db.subtask.create({
      data: {
        id: subtask.id,
        taskId: task.id,
        title: subtask.title,
        done: subtask.done,
        position: subtask.position,
      },
    });
  }

  await db.taskTag.deleteMany({ where: { taskId: task.id } });
  for (const link of task.tags ?? []) {
    const tag = await db.tag.findUnique({ where: { id: link.tag.id } });
    if (!tag || tag.userId !== userId) {
      continue;
    }
    await db.taskTag.create({ data: { taskId: task.id, tagId: tag.id } });
  }

  await db.reminder.deleteMany({ where: { taskId: task.id } });
  for (const reminder of task.reminders ?? []) {
    await db.reminder.create({
      data: {
        id: reminder.id,
        taskId: task.id,
        offsetMin: reminder.offsetMin,
        sentAt: parseImportDate(reminder.sentAt ?? null),
      },
    });
  }
}

async function importTask(
  userId: string,
  projectId: string,
  task: BundleTask,
  mode: ImportMode,
): Promise<void> {
  await assertTaskMergeAllowed(userId, task.id, mode);
  if (task.status === "DONE") {
    //upsert ниже не пишет invoiceId, поэтому гейт работает по тому invoiceId,
    //который останется в силе: существующий в БД, иначе — из бандла (новая
    //задача в merge или любая задача в replace после очистки данных).
    //Импорт в этом проекте не собирает per-item ошибки — отказ гейта бросает
    //исключение и прерывает импорт, как прочие ValidationError здесь.
    const existing = await db.task.findUnique({ where: { id: task.id } });
    await assertTaskPayable({
      id: task.id,
      invoiceId: existing?.invoiceId ?? task.invoiceId ?? null,
    });
  }
  await db.task.upsert({
    where: { id: task.id },
    create: {
      id: task.id,
      projectId,
      title: task.title,
      description: task.description ?? "",
      status: task.status as Prisma.TaskCreateInput["status"],
      priority: task.priority as Prisma.TaskCreateInput["priority"],
      dueAt: parseImportDate(task.dueAt ?? null),
      estimateMin: task.estimateMin ?? null,
      position: task.position ?? 0,
      recurrenceId: task.recurrenceId ?? null,
      createdAt: parseImportDate(task.createdAt) ?? undefined,
      updatedAt: parseImportDate(task.updatedAt) ?? undefined,
      completedAt: parseImportDate(task.completedAt ?? null),
    },
    update: {
      projectId,
      title: task.title,
      description: task.description ?? "",
      status: task.status as Prisma.TaskUpdateInput["status"],
      priority: task.priority as Prisma.TaskUpdateInput["priority"],
      dueAt: parseImportDate(task.dueAt ?? null),
      estimateMin: task.estimateMin ?? null,
      position: task.position ?? 0,
      recurrenceId: task.recurrenceId ?? null,
      completedAt: parseImportDate(task.completedAt ?? null),
    },
  });
  await replaceTaskChildren(userId, task);
}

async function importProject(
  userId: string,
  areaId: string,
  project: BundleProject,
  mode: ImportMode,
): Promise<void> {
  await assertProjectMergeAllowed(userId, project.id, mode);
  await db.project.upsert({
    where: { id: project.id },
    create: {
      id: project.id,
      areaId,
      name: project.name,
      archived: project.archived ?? false,
    },
    update: { name: project.name, archived: project.archived ?? false, areaId },
  });
  for (const task of project.tasks ?? []) {
    await importTask(userId, project.id, task, mode);
  }
}

async function importArea(userId: string, area: BundleArea, mode: ImportMode): Promise<void> {
  await assertAreaMergeAllowed(userId, area.id, mode);
  await db.area.upsert({
    where: { id: area.id },
    create: {
      id: area.id,
      userId,
      name: area.name,
      color: area.color,
      position: area.position,
    },
    update: { name: area.name, color: area.color, position: area.position },
  });
  for (const project of area.projects ?? []) {
    await importProject(userId, area.id, project, mode);
  }
}

export async function importAreasTree(
  userId: string,
  bundle: ExportBundleInput,
  mode: ImportMode,
): Promise<void> {
  for (const area of bundle.areas) {
    await importArea(userId, area, mode);
  }
}
