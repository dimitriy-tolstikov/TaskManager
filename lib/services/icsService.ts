import type { TaskWithRelations } from "@/lib/services/taskInclude";
import { listTasks } from "@/lib/services/taskService";

export interface IcsExportRange {
  from?: Date;
  to?: Date;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function formatIcsUtc(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function foldLine(line: string): string {
  if (line.length <= 75) {
    return line;
  }
  const parts = [line.slice(0, 75)];
  let offset = 75;
  while (offset < line.length) {
    parts.push(`\r\n ${line.slice(offset, offset + 74)}`);
    offset += 74;
  }
  return parts.join("");
}

export function buildIcsEvent(
  task: Pick<TaskWithRelations, "id" | "title" | "description" | "dueAt">,
): string {
  if (!task.dueAt) {
    return "";
  }
  const start = task.dueAt;
  const end = new Date(start.getTime() + 30 * 60_000);
  const lines = [
    "BEGIN:VEVENT",
    `UID:task-${task.id}@taskmanager`,
    `DTSTAMP:${formatIcsUtc(new Date())}`,
    `DTSTART:${formatIcsUtc(start)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(task.title)}`,
  ];
  if (task.description.trim()) {
    lines.push(`DESCRIPTION:${escapeIcsText(task.description.trim())}`);
  }
  lines.push("END:VEVENT");
  return lines.map(foldLine).join("\r\n");
}

export function buildIcsCalendar(events: string[]): string {
  const body = events.filter(Boolean).join("\r\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Task Manager//RU",
    "CALSCALE:GREGORIAN",
    body,
    "END:VCALENDAR",
  ].join("\r\n");
}

export async function buildTasksIcs(userId: string, range: IcsExportRange = {}): Promise<string> {
  const filters: { dueFrom?: Date; dueTo?: Date } = {};
  if (range.from) {
    filters.dueFrom = range.from;
  }
  if (range.to) {
    filters.dueTo = range.to;
  }
  const tasks = await listTasks(userId, filters);
  const withDue = tasks.filter(
    (task): task is TaskWithRelations & { dueAt: Date } => task.dueAt !== null,
  );
  return buildIcsCalendar(withDue.map((task) => buildIcsEvent(task)));
}
