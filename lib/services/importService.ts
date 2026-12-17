import { db } from "@/lib/db";
import { UnauthorizedError, ValidationError } from "@/lib/errors";
import { importAreasTree } from "@/lib/services/importBundleAreas";
import {
  assertUserOwnsArea,
  assertUserOwnsGoal,
  assertUserOwnsProject,
  assertUserOwnsTask,
  parseImportDate,
} from "@/lib/services/importServiceUtils";
import type { ExportBundleInput, ImportMode } from "@/lib/validation/export";

async function clearUserData(userId: string): Promise<void> {
  await db.$transaction([
    db.timeEntry.deleteMany({ where: { userId } }),
    db.goal.deleteMany({ where: { userId } }),
    db.tag.deleteMany({ where: { userId } }),
    db.area.deleteMany({ where: { userId } }),
  ]);
}

async function upsertTagsFromBundle(userId: string, bundle: ExportBundleInput): Promise<void> {
  const tags = bundle.areas.flatMap((area) =>
    (area.projects ?? []).flatMap((project) =>
      (project.tasks ?? []).flatMap((task) => task.tags ?? []),
    ),
  );
  const byId = new Map(tags.map((link) => [link.tag.id, link.tag.name]));
  for (const [id, name] of byId) {
    await db.tag.upsert({
      where: { userId_name: { userId, name } },
      create: { id, userId, name },
      update: { name },
    });
  }
}

async function importRecurrenceRules(
  userId: string,
  bundle: ExportBundleInput,
  mode: ImportMode,
): Promise<void> {
  for (const rule of bundle.recurrenceRules ?? []) {
    if (mode === "merge") {
      const owned = await db.recurrenceRule.findFirst({
        where: { id: rule.id, tasks: { some: { project: { area: { userId } } } } },
      });
      const foreign = owned ? null : await db.recurrenceRule.findUnique({ where: { id: rule.id } });
      if (foreign) {
        throw new ValidationError(`Правило повторения ${rule.id} занято другим пользователем`);
      }
    }
    await db.recurrenceRule.upsert({
      where: { id: rule.id },
      create: {
        id: rule.id,
        rrule: rule.rrule,
        nextRunAt: parseImportDate(rule.nextRunAt ?? null),
      },
      update: {
        rrule: rule.rrule,
        nextRunAt: parseImportDate(rule.nextRunAt ?? null),
      },
    });
  }
}

async function importGoals(userId: string, bundle: ExportBundleInput, mode: ImportMode) {
  for (const goal of bundle.goals) {
    if (mode === "merge") {
      const existing = await db.goal.findUnique({ where: { id: goal.id } });
      if (existing) {
        await assertUserOwnsGoal(userId, goal.id);
      } else if (goal.userId && goal.userId !== userId) {
        throw new ValidationError(`Цель ${goal.id} не принадлежит вам`);
      }
    }
    await db.goal.upsert({
      where: { id: goal.id },
      create: {
        id: goal.id,
        userId,
        name: goal.name,
        startTime: goal.startTime,
        endTime: goal.endTime,
        daysOfWeek: goal.daysOfWeek,
        active: goal.active,
      },
      update: {
        name: goal.name,
        startTime: goal.startTime,
        endTime: goal.endTime,
        daysOfWeek: goal.daysOfWeek,
        active: goal.active,
      },
    });

    await db.goalTarget.deleteMany({ where: { goalId: goal.id } });
    for (const target of goal.targets ?? []) {
      if (target.areaId) {
        await assertUserOwnsArea(userId, target.areaId);
      }
      if (target.projectId) {
        await assertUserOwnsProject(userId, target.projectId);
      }
      await db.goalTarget.create({
        data: {
          id: target.id,
          goalId: goal.id,
          areaId: target.areaId,
          projectId: target.projectId,
          requiredCount: target.requiredCount,
        },
      });
    }
  }
}

async function importTimeEntries(userId: string, bundle: ExportBundleInput, mode: ImportMode) {
  for (const entry of bundle.timeEntries ?? []) {
    await assertUserOwnsTask(userId, entry.taskId);
    if (mode === "merge") {
      const existing = await db.timeEntry.findUnique({ where: { id: entry.id } });
      if (existing && existing.userId !== userId) {
        throw new ValidationError(`Запись времени ${entry.id} не принадлежит вам`);
      }
    }
    await db.timeEntry.upsert({
      where: { id: entry.id },
      create: {
        id: entry.id,
        userId,
        taskId: entry.taskId,
        startedAt: parseImportDate(entry.startedAt) ?? new Date(),
        endedAt: parseImportDate(entry.endedAt ?? null),
        durationMin: entry.durationMin ?? null,
      },
      update: {
        taskId: entry.taskId,
        startedAt: parseImportDate(entry.startedAt) ?? new Date(),
        endedAt: parseImportDate(entry.endedAt ?? null),
        durationMin: entry.durationMin ?? null,
      },
    });
  }
}

export async function importExportBundle(
  userId: string,
  userEmail: string,
  bundle: ExportBundleInput,
  mode: ImportMode,
): Promise<void> {
  if (bundle.user.email !== userEmail) {
    throw new UnauthorizedError("Файл экспорта принадлежит другому пользователю");
  }

  if (mode === "replace") {
    await clearUserData(userId);
  }
  await upsertTagsFromBundle(userId, bundle);
  await importRecurrenceRules(userId, bundle, mode);
  await importAreasTree(userId, bundle, mode);
  await importGoals(userId, bundle, mode);
  await importTimeEntries(userId, bundle, mode);
}
