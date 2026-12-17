import { db } from "@/lib/db";
import { ValidationError } from "@/lib/errors";

export function parseImportDate(value: string | null | undefined): Date | null {
  if (value == null || value === "") {
    return null;
  }
  return new Date(value);
}

export async function assertUserOwnsArea(userId: string, areaId: string): Promise<void> {
  const area = await db.area.findFirst({ where: { id: areaId, userId } });
  if (!area) {
    throw new ValidationError(`Направление ${areaId} не принадлежит вам`);
  }
}

export async function assertUserOwnsProject(userId: string, projectId: string): Promise<void> {
  const project = await db.project.findFirst({
    where: { id: projectId, area: { userId } },
  });
  if (!project) {
    throw new ValidationError(`Проект ${projectId} не принадлежит вам`);
  }
}

export async function assertUserOwnsTask(userId: string, taskId: string): Promise<void> {
  const task = await db.task.findFirst({
    where: { id: taskId, project: { area: { userId } } },
  });
  if (!task) {
    throw new ValidationError(`Задача ${taskId} не принадлежит вам`);
  }
}

export async function assertUserOwnsGoal(userId: string, goalId: string): Promise<void> {
  const goal = await db.goal.findFirst({ where: { id: goalId, userId } });
  if (!goal) {
    throw new ValidationError(`Цель ${goalId} не принадлежит вам`);
  }
}
