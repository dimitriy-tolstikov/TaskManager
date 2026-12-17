"use client";

import { useEffect, useState } from "react";

import { TaskTimerControl } from "@/components/tasks/TaskTimerControl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addManualTime, getTaskTime, type TaskDto } from "@/lib/apiClient";
import { formatDurationMin } from "@/lib/timeUtils";

interface TaskTimeSectionProps {
  task: TaskDto;
  activeTaskId: string | null;
  activeStartedAt: string | null;
  onStart: (taskId: string) => Promise<void>;
  onStop: () => Promise<void>;
  onChanged: () => Promise<void>;
}

export function TaskTimeSection({
  task,
  activeTaskId,
  activeStartedAt,
  onStart,
  onStop,
  onChanged,
}: TaskTimeSectionProps) {
  const [totalMin, setTotalMin] = useState(0);
  const [manualMin, setManualMin] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function loadSummary() {
    const summary = await getTaskTime(task.id);
    setTotalMin(summary.totalMin);
  }

  useEffect(() => {
    let cancelled = false;
    void getTaskTime(task.id).then((summary) => {
      if (!cancelled) {
        setTotalMin(summary.totalMin);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [task.id, activeTaskId]);

  const estimate = task.estimateMin;
  const isOverEstimate = estimate !== null && totalMin > estimate;

  async function handleManualAdd() {
    const minutes = Number(manualMin);
    if (!Number.isFinite(minutes) || minutes < 1) {
      setError("Введите длительность в минутах");
      return;
    }
    setError(null);
    await addManualTime(task.id, minutes);
    setManualMin("");
    await loadSummary();
    await onChanged();
  }

  return (
    <div className="space-y-3 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium">Учёт времени</p>
          <p className="text-xs text-muted-foreground">
            Факт: {formatDurationMin(totalMin)}
            {estimate !== null && (
              <span className={isOverEstimate ? "text-destructive" : ""}>
                {" "}
                · оценка {formatDurationMin(estimate)}
              </span>
            )}
          </p>
        </div>
        <TaskTimerControl
          taskId={task.id}
          isActive={activeTaskId === task.id}
          startedAt={activeTaskId === task.id ? activeStartedAt : null}
          onStart={onStart}
          onStop={onStop}
        />
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label htmlFor="manual-time">Ручной ввод, мин</Label>
          <Input
            id="manual-time"
            type="number"
            min={1}
            className="w-28"
            value={manualMin}
            onChange={(event) => setManualMin(event.target.value)}
          />
        </div>
        <Button type="button" variant="outline" onClick={handleManualAdd}>
          Добавить
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
