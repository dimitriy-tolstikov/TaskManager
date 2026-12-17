/** When a reminder should fire: deadline minus offset. */
export function reminderFireAt(dueAt: Date, offsetMin: number): Date {
  return new Date(dueAt.getTime() - offsetMin * 60_000);
}

export function isReminderDue(
  dueAt: Date | null,
  offsetMin: number,
  sentAt: Date | null,
  now: Date,
): boolean {
  if (sentAt !== null || dueAt === null) {
    return false;
  }
  return reminderFireAt(dueAt, offsetMin).getTime() <= now.getTime();
}

export function formatReminderOffset(offsetMin: number): string {
  if (offsetMin < 60) {
    return `за ${offsetMin} мин`;
  }
  if (offsetMin < 24 * 60) {
    const hours = Math.round(offsetMin / 60);
    return `за ${hours} ч`;
  }
  const days = Math.round(offsetMin / (24 * 60));
  return `за ${days} дн`;
}
