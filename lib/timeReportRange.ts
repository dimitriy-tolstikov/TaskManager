export type TimeReportPeriod = "day" | "week" | "month";

export interface TimeReportRange {
  from: string;
  to: string;
  period: TimeReportPeriod;
}

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function endOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(23, 59, 59, 999);
  return copy;
}

export function rangeForPeriod(period: TimeReportPeriod, anchor = new Date()): TimeReportRange {
  const end = endOfDay(anchor);
  const start = startOfDay(anchor);
  if (period === "day") {
    return { from: start.toISOString(), to: end.toISOString(), period };
  }
  if (period === "week") {
    const weekStart = new Date(start);
    const weekday = (weekStart.getDay() + 6) % 7;
    weekStart.setDate(weekStart.getDate() - weekday);
    return { from: weekStart.toISOString(), to: end.toISOString(), period };
  }
  const monthStart = new Date(start.getFullYear(), start.getMonth(), 1);
  return { from: monthStart.toISOString(), to: end.toISOString(), period };
}
