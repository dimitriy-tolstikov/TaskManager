import type { TimeEntry } from "@prisma/client";

/** Minutes tracked for an entry; running timers use `now` as the open end. */
export function entryDurationMin(entry: TimeEntry, now = new Date()): number {
  if (entry.durationMin !== null) {
    return entry.durationMin;
  }
  const endMs = (entry.endedAt ?? now).getTime();
  return Math.max(0, Math.round((endMs - entry.startedAt.getTime()) / 60_000));
}

export function sumEntryMinutes(entries: TimeEntry[], now = new Date()): number {
  return entries.reduce((total, entry) => total + entryDurationMin(entry, now), 0);
}

export function formatDurationMin(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) {
    return `${mins} мин`;
  }
  if (mins === 0) {
    return `${hours} ч`;
  }
  return `${hours} ч ${mins} мин`;
}

export function formatElapsedSeconds(totalSec: number): string {
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
