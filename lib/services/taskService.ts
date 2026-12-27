import type { Prisma, Project, Task, TaskStatus } from "@prisma/client";

import { assertTaskPayable } from "@/lib/billingGate";
import { db } from "@/lib/db";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { ensureInboxProject, getOwnedProject } from "@/lib/services/projectService";
import {
  completeRecurringTask,
  deleteRuleIfUnused,
  isCompletingRecurringTask,
  isReopeningRecurringTask,
  reopenRecurringTask,
  syncRecurrenceRule,
} from "@/lib/services/recurrenceService";
import { resolveTagIds } from "@/lib/services/tagService";
import { taskInclude, type TaskWithRelations } from "@/lib/services/taskInclude";
import { dispatchTaskEvent } from "@/lib/services/webhookService";
import type { BulkUpdateTasksInput } from "@/lib/validation/bulk";
import type { CreateTaskInput, TaskFiltersInput, UpdateTaskInput } from "@/lib/validation/tasks";

export type { TaskWithRelations } from "@/lib/services/taskInclude";

export function listTasks(userId: string, filters: TaskFiltersInput): Promise<TaskWithRelations[]> {
  return db.task.findMany({
    where: buildTaskWhere(userId, filters),
    include: taskInclude,
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  });
}

function buildTaskWhere(userId: string, filters: TaskFiltersInput): Prisma.TaskWhereInput {
  const isOverdue = filters.overdue === "true";
  return {
    project: { area: { userId, ...(filters.areaId ? { id: filters.areaId } : {}) } },
    ...(filters.projectId ? { projectId: filters.projectId } : {}),
    ...statusWhere(filters.status, isOverdue),
    ...(filters.priority ? { priority: filters.priority } : {}),
    ...(filters.tag ? { tags: { some: { tag: { userId, name: filters.tag } } } } : {}),
    ...(filters.q ? { OR: searchClauses(filters.q) } : {}),
    ...dueAtWhere(filters, isOverdue),
  };
}

function dueAtWhere(filters: TaskFiltersInput, isOverdue: boolean) {
  const dueAt: Prisma.DateTimeFilter = {
    ...(isOverdue ? { lt: new Date() } : {}),
    ...(filters.dueFrom ? { gte: filters.dueFrom } : {}),
    ...(filters.dueTo ? { lte: filters.dueTo } : {}),
  };
  return Object.keys(dueAt).length > 0 ? { dueAt } : {};
}

function searchClauses(q: string): Prisma.TaskWhereInput[] {
  return [
    { title: { contains: q, mode: "insensitive" } },
    { description: { contains: q, mode: "insensitive" } },
  ];
}

function statusWhere(status: TaskStatus | undefined, isOverdue: boolean) {
  if (status) {
    return { status };
  }
  // Overdue only makes sense for tasks that are not finished yet.
  return isOverdue ? { status: { notIn: ["DONE", "CANCELLED"] as TaskStatus[] } } : {};
}

export async function createTask(
  userId: string,
  input: CreateTaskInput,
): Promise<TaskWithRelations> {
  if (input.status === "DONE") {
    // Id задачи генерируется БД при вставке — до записи его ещё нет, поэтому
    // на создании проверяем только факт оплаты; привязку счёта к объекту здесь
    // проверить невозможно (счёт не может ссылаться на несуществующий id).
    // Все update-пути передают id и требуют привязку.
    await assertTaskPayable({ invoiceId: input.invoiceId });
  }
  const project = await resolveTargetProject(userId, input);
  const tagIds = await resolveTagIds(userId, input.tags ?? []);
  const task = await db.task.create({
    data: {
      title: input.title,
      description: input.description ?? "",
      status: input.status ?? "BACKLOG",
      priority: input.priority ?? "MED",
      dueAt: input.dueAt ?? null,
      estimateMin: input.estimateMin ?? null,
      completedAt: input.status === "DONE" ? new Date() : null,
      invoiceId: input.invoiceId ?? null,
      project: { connect: { id: project.id } },
      tags: { create: tagIds.map((tagId) => ({ tag: { connect: { id: tagId } } })) },
    },
    include: taskInclude,
  });
  dispatchTaskEvent(userId, "task.created", task);
  return task;
}

async function resolveTargetProject(userId: string, input: CreateTaskInput): Promise<Project> {
  if (input.projectId) {
    return getOwnedProject(userId, input.projectId);
  }
  if (input.areaId) {
    const project = await db.project.findFirst({
      where: { areaId: input.areaId, archived: false, area: { userId } },
      orderBy: { name: "asc" },
    });
    if (!project) {
      throw new ValidationError("В этом направлении нет проекта — сначала создайте проект");
    }
    return project;
  }
  return ensureInboxProject(userId);
}

export async function getOwnedTask(userId: string, taskId: string): Promise<Task> {
  const task = await db.task.findFirst({ where: { id: taskId, project: { area: { userId } } } });
  if (!task) {
    throw new NotFoundError("Задача не найдена");
  }
  return task;
}

export async function getTask(userId: string, taskId: string): Promise<TaskWithRelations> {
  const task = await db.task.findFirst({
    where: { id: taskId, project: { area: { userId } } },
    include: taskInclude,
  });
  if (!task) {
    throw new NotFoundError("Задача не найдена");
  }
  return task;
}

export async function updateTask(
  userId: string,
  taskId: string,
  input: UpdateTaskInput,
): Promise<TaskWithRelations> {
  const current = await getOwnedTask(userId, taskId);
  if (input.status === "DONE" && current.status !== "DONE") {
    await assertTaskPayable({
      id: current.id,
      invoiceId: input.invoiceId !== undefined ? input.invoiceId : current.invoiceId,
    });
  }
  if (input.projectId) {
    await getOwnedProject(userId, input.projectId);
  }
  const tagIds = input.tags ? await resolveTagIds(userId, input.tags) : null;
  const updateData = buildUpdateData(input, current, tagIds);
  if (isCompletingRecurringTask(current, input)) {
    const recurring = await completeRecurringTask(current, input, updateData, tagIds);
    dispatchTaskEvent(userId, "task.updated", recurring);
    return recurring;
  }
  if (isReopeningRecurringTask(current, input)) {
    const reopened = await reopenRecurringTask(current, updateData);
    dispatchTaskEvent(userId, "task.updated", reopened);
    return reopened;
  }
  const recurrence = await syncRecurrenceRule(current, input);
  const updated = await db.task.update({
    where: { id: current.id },
    data: { ...updateData, ...recurrence.data },
    include: taskInclude,
  });
  if (recurrence.orphanRuleId) {
    await deleteRuleIfUnused(recurrence.orphanRuleId);
  }
  dispatchTaskEvent(userId, "task.updated", updated);
  return updated;
}

function buildUpdateData(
  input: UpdateTaskInput,
  current: Task,
  tagIds: string[] | null,
): Prisma.TaskUpdateInput {
  return {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.projectId ? { project: { connect: { id: input.projectId } } } : {}),
    ...(input.priority ? { priority: input.priority } : {}),
    ...(input.dueAt !== undefined ? { dueAt: input.dueAt } : {}),
    ...(input.estimateMin !== undefined ? { estimateMin: input.estimateMin } : {}),
    ...(input.invoiceId !== undefined ? { invoiceId: input.invoiceId } : {}),
    ...statusTransition(input.status, current.status),
    ...(tagIds ? { tags: { deleteMany: {}, create: linkTags(tagIds) } } : {}),
  };
}

function linkTags(tagIds: string[]) {
  return tagIds.map((tagId) => ({ tag: { connect: { id: tagId } } }));
}

function statusTransition(next: TaskStatus | undefined, currentStatus: TaskStatus) {
  if (!next || next === currentStatus) {
    return next ? { status: next } : {};
  }
  if (next === "DONE") {
    return { status: next, completedAt: new Date() };
  }
  return { status: next, completedAt: currentStatus === "DONE" ? null : undefined };
}

export async function bulkUpdateTasks(
  userId: string,
  input: BulkUpdateTasksInput,
): Promise<{ updated: number }> {
  const owned = await db.task.findMany({
    where: { id: { in: input.taskIds }, project: { area: { userId } } },
    include: { tags: { include: { tag: true } } },
  });
  if (owned.length !== input.taskIds.length) {
    throw new ValidationError("Некоторые задачи не найдены");
  }
  if (input.status === "DONE") {
    for (const task of owned) {
      if (task.status !== "DONE") {
        await assertTaskPayable(task);
      }
    }
  }
  const updates = owned
    .map((task) => ({ task, data: buildBulkData(task, input) }))
    .filter((entry) => Object.keys(entry.data).length > 0);
  if (updates.length > 0) {
    await db.$transaction(
      updates.map((entry) => db.task.update({ where: { id: entry.task.id }, data: entry.data })),
    );
  }
  if (input.addTag) {
    await linkBulkTags(userId, owned, input.addTag);
  }
  return { updated: owned.length };
}

function buildBulkData(task: Task, input: BulkUpdateTasksInput): Prisma.TaskUpdateInput {
  const data: Prisma.TaskUpdateInput = {};
  if (input.status) {
    Object.assign(data, statusTransition(input.status, task.status));
  }
  if (input.shiftDueDays === 1 && task.dueAt) {
    data.dueAt = new Date(task.dueAt.getTime() + 86_400_000);
  }
  return data;
}

async function linkBulkTags(
  userId: string,
  tasks: { id: string; tags: { tag: { name: string } }[] }[],
  tagName: string,
): Promise<void> {
  const tagIds = await resolveTagIds(userId, [tagName]);
  const tagId = tagIds[0];
  const creates = tasks
    .filter((task) => !task.tags.some((link) => link.tag.name === tagName))
    .map((task) => db.taskTag.create({ data: { taskId: task.id, tagId } }));
  if (creates.length > 0) {
    await db.$transaction(creates);
  }
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  const task = await getOwnedTask(userId, taskId);
  await db.task.delete({ where: { id: task.id } });
  if (task.recurrenceId) {
    await deleteRuleIfUnused(task.recurrenceId);
  }
}
