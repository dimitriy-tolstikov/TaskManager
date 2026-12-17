"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";
import { getTimeReport, type TimeReportRowDto } from "@/lib/apiClient";
import { rangeForPeriod, type TimeReportPeriod } from "@/lib/timeReportRange";
import { formatDurationMin } from "@/lib/timeUtils";

const PERIOD_LABELS: Record<TimeReportPeriod, string> = {
  day: "День",
  week: "Неделя",
  month: "Месяц",
};

export function TimeReportView() {
  const [period, setPeriod] = useState<TimeReportPeriod>("week");
  const [rows, setRows] = useState<TimeReportRowDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const range = rangeForPeriod(period);
    void getTimeReport(range.from, range.to)
      .then((data) => {
        if (!cancelled) {
          setRows(data);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  const chartData = rows.map((row) => ({
    name: row.projectName,
    hours: Math.round((row.totalMin / 60) * 10) / 10,
    totalMin: row.totalMin,
    areaName: row.areaName,
  }));

  const grandTotal = rows.reduce((sum, row) => sum + row.totalMin, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(PERIOD_LABELS) as TimeReportPeriod[]).map((key) => (
          <Button
            key={key}
            variant={period === key ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setPeriod(key);
              setIsLoading(true);
            }}
          >
            {PERIOD_LABELS[key]}
          </Button>
        ))}
        <span className="ml-auto text-sm text-muted-foreground">
          Всего: {formatDurationMin(grandTotal)}
        </span>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">За период нет записей времени.</p>
      ) : (
        <>
          <div className="h-64 w-full rounded-lg border border-border p-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12 }}
                  interval={0}
                  angle={-20}
                  height={60}
                />
                <YAxis tick={{ fontSize: 12 }} unit=" ч" />
                <Tooltip
                  formatter={(value) => [`${value} ч`, "Время"]}
                  labelFormatter={(_, payload) => {
                    const item = payload?.[0]?.payload as
                      { areaName: string; name: string } | undefined;
                    return item ? `${item.areaName} / ${item.name}` : "";
                  }}
                />
                <Bar dataKey="hours" fill="var(--chart-1)" radius={4} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="px-3 py-2 font-medium">Направление</th>
                  <th className="px-3 py-2 font-medium">Проект</th>
                  <th className="px-3 py-2 font-medium">Время</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.projectId} className="border-t border-border">
                    <td className="px-3 py-2">{row.areaName}</td>
                    <td className="px-3 py-2">{row.projectName}</td>
                    <td className="px-3 py-2 tabular-nums">{formatDurationMin(row.totalMin)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
