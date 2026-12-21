"use client";

import { CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useMemo, useState } from "react";

import { useDateTimePreferences } from "@/components/providers/DateTimePreferencesProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getMonthGridDays, isSameDay } from "@/lib/calendarUtils";
import {
  dateFromLocalParts,
  formatDueDateTimeLabel,
  from12Hour,
  localPartsFromDate,
  parseLocalDateTimeValue,
  to12Hour,
  toLocalDateTimeValue,
  weekdayLabels,
  type LocalDateTimeParts,
} from "@/lib/dateTimePreferences";
import { cn } from "@/lib/utils";

interface DueDateTimePickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
}

function defaultParts(): LocalDateTimeParts {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  return localPartsFromDate(now);
}

function partsFromValue(value: string): LocalDateTimeParts {
  return parseLocalDateTimeValue(value) ?? defaultParts();
}

const MINUTE_OPTIONS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

// eslint-disable-next-line max-lines-per-function -- calendar popover + 12/24h time fields
export function DueDateTimePicker({ id, value, onChange }: DueDateTimePickerProps) {
  const { preferences } = useDateTimePreferences();
  const [open, setOpen] = useState(false);
  const parts = useMemo(() => partsFromValue(value), [value]);
  const [viewMonth, setViewMonth] = useState(() => new Date(parts.year, parts.month - 1, 1));

  const labels = weekdayLabels(preferences.weekStartsOn);
  const gridDays = getMonthGridDays(viewMonth, preferences.weekStartsOn);
  const selectedDate = value ? dateFromLocalParts(parts) : null;
  const { hour12, period } = to12Hour(parts.hour);

  function emit(nextParts: LocalDateTimeParts) {
    onChange(toLocalDateTimeValue(nextParts));
  }

  function selectDay(day: Date) {
    const next = {
      ...parts,
      year: day.getFullYear(),
      month: day.getMonth() + 1,
      day: day.getDate(),
    };
    emit(next);
  }

  function shiftMonth(delta: number) {
    setViewMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  }

  function handleHour24Change(raw: string) {
    const hour = Math.min(23, Math.max(0, Number(raw) || 0));
    emit({ ...parts, hour });
  }

  function handleHour12Change(raw: string) {
    const hour12Value = Math.min(12, Math.max(1, Number(raw) || 1));
    emit({ ...parts, hour: from12Hour(hour12Value, period) });
  }

  function handlePeriodChange(nextPeriod: "AM" | "PM") {
    emit({ ...parts, hour: from12Hour(hour12, nextPeriod) });
  }

  function handleMinuteChange(raw: string) {
    emit({ ...parts, minute: Math.min(59, Math.max(0, Number(raw) || 0)) });
  }

  const monthTitle = viewMonth.toLocaleDateString("ru-RU", { month: "long", year: "numeric" });

  return (
    <div className="flex gap-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          type="button"
          className={cn(
            "flex h-9 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-left text-sm shadow-xs",
            "hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          )}
        >
          <span className={cn(!value && "text-muted-foreground")}>
            {formatDueDateTimeLabel(value, preferences)}
          </span>
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </PopoverTrigger>
        <PopoverContent className="w-[min(100vw-2rem,20rem)] p-3" align="start">
          <div className="mb-2 flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Предыдущий месяц"
              onClick={() => shiftMonth(-1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-sm font-medium capitalize">{monthTitle}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Следующий месяц"
              onClick={() => shiftMonth(1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-xs text-muted-foreground">
            {labels.map((label) => (
              <div key={label} className="py-1 font-medium">
                {label}
              </div>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-0.5">
            {gridDays.map((day) => {
              const outside = day.getMonth() !== viewMonth.getMonth();
              const selected = selectedDate !== null && isSameDay(day, selectedDate);
              const today = isSameDay(day, new Date());
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => selectDay(day)}
                  className={cn(
                    "h-8 rounded-md text-sm hover:bg-muted",
                    outside && "text-muted-foreground/60",
                    selected && "bg-primary text-primary-foreground hover:bg-primary/90",
                    today && !selected && "ring-1 ring-primary/40",
                  )}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-border pt-3">
            {preferences.timeFormat === "24" ? (
              <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                Час
                <Input
                  type="number"
                  min={0}
                  max={23}
                  className="h-8 w-16"
                  value={parts.hour}
                  onChange={(event) => handleHour24Change(event.target.value)}
                />
              </label>
            ) : (
              <>
                <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                  Час
                  <Input
                    type="number"
                    min={1}
                    max={12}
                    className="h-8 w-14"
                    value={hour12}
                    onChange={(event) => handleHour12Change(event.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                  AM/PM
                  <select
                    className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
                    value={period}
                    onChange={(event) => handlePeriodChange(event.target.value as "AM" | "PM")}
                  >
                    <option value="AM">AM</option>
                    <option value="PM">PM</option>
                  </select>
                </label>
              </>
            )}
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Мин
              <select
                className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
                value={parts.minute}
                onChange={(event) => handleMinuteChange(event.target.value)}
              >
                {MINUTE_OPTIONS.map((minute) => (
                  <option key={minute} value={minute}>
                    {String(minute).padStart(2, "0")}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <PickerFooter value={value} onChange={onChange} onClose={() => setOpen(false)} />
        </PopoverContent>
      </Popover>
      {value ? (
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="shrink-0"
          aria-label="Очистить дедлайн"
          onClick={() => onChange("")}
        >
          <X className="size-4" />
        </Button>
      ) : null}
    </div>
  );
}

function PickerFooter({
  value,
  onChange,
  onClose,
}: {
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
}) {
  if (!value) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-3 w-full"
        onClick={() => {
          onChange(toLocalDateTimeValue(defaultParts()));
        }}
      >
        Сейчас
      </Button>
    );
  }
  return (
    <Button type="button" size="sm" className="mt-3 w-full" onClick={onClose}>
      Готово
    </Button>
  );
}
