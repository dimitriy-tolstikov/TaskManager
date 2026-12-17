"use client";

import { X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addReminder, deleteReminder, type TaskDto } from "@/lib/apiClient";
import { formatReminderOffset } from "@/lib/reminderUtils";

const PRESET_OFFSETS = [15, 60, 24 * 60];

interface ReminderListProps {
  task: TaskDto;
  onChanged: () => Promise<void>;
}

export function ReminderList({ task, onChanged }: ReminderListProps) {
  const [offsetMin, setOffsetMin] = useState("60");
  const [error, setError] = useState<string | null>(null);
  const hasDue = Boolean(task.dueAt);

  async function handleAdd(minutes: number) {
    setError(null);
    try {
      await addReminder(task.id, minutes);
      await onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Что-то пошло не так");
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Напоминания</p>
      {!hasDue && (
        <p className="text-sm text-muted-foreground">
          Укажите срок задачи, чтобы добавить напоминание.
        </p>
      )}
      {task.reminders.map((reminder) => (
        <div key={reminder.id} className="flex items-center gap-2 text-sm">
          <span className="flex-1">{formatReminderOffset(reminder.offsetMin)} до срока</span>
          {reminder.sentAt && <span className="text-xs text-muted-foreground">отправлено</span>}
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Удалить напоминание"
            onClick={async () => {
              await deleteReminder(reminder.id);
              await onChanged();
            }}
          >
            <X />
          </Button>
        </div>
      ))}
      {hasDue && (
        <div className="flex flex-wrap items-center gap-2">
          {PRESET_OFFSETS.map((minutes) => (
            <Button
              key={minutes}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleAdd(minutes)}
            >
              {formatReminderOffset(minutes)}
            </Button>
          ))}
          <Input
            type="number"
            min={1}
            className="w-24"
            value={offsetMin}
            onChange={(event) => setOffsetMin(event.target.value)}
            aria-label="Минут до срока"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              const minutes = Number(offsetMin);
              if (Number.isFinite(minutes) && minutes >= 1) {
                void handleAdd(minutes);
              }
            }}
          >
            Добавить
          </Button>
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
