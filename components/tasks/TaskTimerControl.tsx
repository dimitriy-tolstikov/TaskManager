"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatElapsedSeconds } from "@/lib/timeUtils";

interface TaskTimerControlProps {
  taskId: string;
  isActive: boolean;
  startedAt: string | null;
  compact?: boolean;
  onStart: (taskId: string) => Promise<void>;
  onStop: () => Promise<void>;
}

export function TaskTimerControl({
  taskId,
  isActive,
  startedAt,
  compact,
  onStart,
  onStop,
}: TaskTimerControlProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!isActive || !startedAt) {
      return;
    }
    const startMs = new Date(startedAt).getTime();
    const interval = setInterval(() => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, [isActive, startedAt]);

  const displayElapsedSec = isActive && startedAt ? elapsedSec : 0;

  async function handleClick(event: React.MouseEvent) {
    event.stopPropagation();
    setIsBusy(true);
    try {
      if (isActive) {
        await onStop();
      } else {
        await onStart(taskId);
      }
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div
      className="flex items-center gap-1"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {isActive && (
        <span className="text-xs tabular-nums text-muted-foreground">
          {formatElapsedSeconds(displayElapsedSec)}
        </span>
      )}
      <Button
        variant={isActive ? "secondary" : "outline"}
        size={compact ? "icon-xs" : "sm"}
        disabled={isBusy}
        aria-label={isActive ? "Остановить таймер" : "Запустить таймер"}
        onClick={handleClick}
      >
        {isActive ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
      </Button>
    </div>
  );
}
