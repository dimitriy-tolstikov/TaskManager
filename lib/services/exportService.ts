import { db } from "@/lib/db";

const taskExportInclude = {
  subtasks: { orderBy: { position: "asc" as const } },
  tags: { include: { tag: true } },
  reminders: { orderBy: { offsetMin: "asc" as const } },
  recurrence: true,
};

function loadAreas(userId: string) {
  return db.area.findMany({
    where: { userId },
    orderBy: { position: "asc" },
    include: {
      projects: {
        orderBy: { name: "asc" },
        include: {
          tasks: {
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
            include: taskExportInclude,
          },
        },
      },
    },
  });
}

function loadGoals(userId: string) {
  return db.goal.findMany({
    where: { userId },
    include: { targets: true },
  });
}

function loadRecurrenceRules(userId: string) {
  return db.recurrenceRule.findMany({
    where: { tasks: { some: { project: { area: { userId } } } } },
    orderBy: { id: "asc" },
  });
}

function loadTimeEntries(userId: string) {
  return db.timeEntry.findMany({
    where: { userId },
    orderBy: [{ startedAt: "asc" }, { id: "asc" }],
  });
}

export interface ExportBundle {
  exportedAt: string;
  user: { email: string; name: string; theme: string };
  areas: Awaited<ReturnType<typeof loadAreas>>;
  goals: Awaited<ReturnType<typeof loadGoals>>;
  recurrenceRules: Awaited<ReturnType<typeof loadRecurrenceRules>>;
  timeEntries: Awaited<ReturnType<typeof loadTimeEntries>>;
}

export async function buildExportBundle(userId: string): Promise<ExportBundle> {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { email: true, name: true, theme: true },
  });
  const [areas, goals, recurrenceRules, timeEntries] = await Promise.all([
    loadAreas(userId),
    loadGoals(userId),
    loadRecurrenceRules(userId),
    loadTimeEntries(userId),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    user,
    areas,
    goals,
    recurrenceRules,
    timeEntries,
  };
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function buildTasksCsv(userId: string): Promise<string> {
  const tasks = await db.task.findMany({
    where: { project: { area: { userId } } },
    orderBy: [{ projectId: "asc" }, { position: "asc" }],
    include: {
      project: { include: { area: true } },
      tags: { include: { tag: true } },
    },
  });
  const header = "area,project,title,status,priority,dueAt,estimateMin,completedAt,tags";
  const lines = tasks.map((task) => {
    const tags = task.tags.map(({ tag }) => tag.name).join("|");
    return [
      csvEscape(task.project.area.name),
      csvEscape(task.project.name),
      csvEscape(task.title),
      task.status,
      task.priority,
      task.dueAt?.toISOString() ?? "",
      task.estimateMin ?? "",
      task.completedAt?.toISOString() ?? "",
      csvEscape(tags),
    ].join(",");
  });
  return [header, ...lines].join("\n");
}
