"use client";

import { MoreHorizontal, Repeat } from "lucide-react";

import { useDateTimePreferences } from "@/components/providers/DateTimePreferencesProvider";
import { TaskTimerControl } from "@/components/tasks/TaskTimerControl";
import { TaskToggleCheckbox } from "@/components/tasks/TaskToggleCheckbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { TaskDto } from "@/lib/apiClient";
import { t } from "@/lib/i18n";
import { formatDueDate, isOverdue, PRIORITY_LABELS } from "@/lib/taskUtils";
import { formatDurationMin } from "@/lib/timeUtils";
import { cn } from "@/lib/utils";

export interface TaskActions {
  onToggle: (task: TaskDto) => void;
  togglePending?: Record<string, TaskDto["status"]>;
  toggleServerSettled?: Record<string, boolean>;
  toggleFailed?: Record<string, boolean>;
  onToggleAnimationComplete?: (taskId: string) => void;
  onOpen: (task: TaskDto) => void;
  onDelete: (task: TaskDto) => void;
}

interface TaskRowTimerProps {
  activeTaskId: string | null;
  activeStartedAt: string | null;
  actualMin?: number;
  onStartTimer: (taskId: string) => Promise<void>;
  onStopTimer: () => Promise<void>;
}

interface TaskRowSelectionProps {
  selectionMode: boolean;
  isSelected: boolean;
  onSelectToggle: () => void;
}

interface TaskRowProps extends TaskActions, Partial<TaskRowTimerProps> {
  task: TaskDto;
  areaColor?: string;
  selection?: TaskRowSelectionProps;
}

const priorityVariant = { LOW: "outline", MED: "secondary", HIGH: "destructive" } as const;

function TaskRowOverflowMenu({ onDelete }: { onDelete: () => void }) {
  return (
    <span onClick={(event) => event.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11 touch-manipulation sm:min-h-0 sm:min-w-0 sm:size-8"
              aria-label={t("tasks.taskMenu")}
            />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            {t("tasks.delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
}

function TaskRowTags({ task }: { task: TaskDto }) {
  return (
    <>
      {task.tags.map(({ tag }) => (
        <Badge key={tag.id} variant="outline">
          {tag.name}
        </Badge>
      ))}
      <Badge variant={priorityVariant[task.priority]}>{PRIORITY_LABELS[task.priority]}</Badge>
    </>
  );
}

function TaskRowSummary({
  task,
  areaColor,
  showCompletedChrome,
  actualMin,
}: {
  task: TaskDto;
  areaColor?: string;
  showCompletedChrome: boolean;
  actualMin?: number;
}) {
  const { preferences } = useDateTimePreferences();
  const doneSubtasks = task.subtasks.filter((subtask) => subtask.done).length;

  return (
    <div className="min-w-0 flex-1">
      <div
        className={cn(
          "truncate text-sm leading-5",
          showCompletedChrome && "text-muted-foreground line-through decoration-from-font",
        )}
      >
        {task.title}
      </div>
      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        {areaColor && (
          <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: areaColor }} />
        )}
        <span>{task.project.name}</span>
        {task.subtasks.length > 0 && (
          <span>
            · {doneSubtasks}/{task.subtasks.length}
          </span>
        )}
        {task.dueAt && (
          <span className={cn(isOverdue(task) && "font-medium text-destructive")}>
            · {formatDueDate(task.dueAt, preferences)}
          </span>
        )}
        {task.recurrence && (
          <Repeat className="size-3.5 shrink-0" aria-label="Повторяющаяся задача" />
        )}
        {task.estimateMin !== null && actualMin !== undefined && (
          <span>
            · {formatDurationMin(actualMin)} / {formatDurationMin(task.estimateMin)}
          </span>
        )}
      </div>
    </div>
  );
}

export function TaskRow({
  task,
  areaColor,
  onToggle,
  togglePending,
  toggleServerSettled,
  toggleFailed,
  onToggleAnimationComplete,
  onOpen,
  onDelete,
  activeTaskId,
  activeStartedAt,
  actualMin,
  onStartTimer,
  onStopTimer,
  selection,
}: TaskRowProps) {
  const pendingTarget = togglePending?.[task.id];
  const showCompletedChrome = task.status === "DONE" && pendingTarget === undefined;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(task)}
      onKeyDown={(event) => event.key === "Enter" && onOpen(task)}
      className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card px-3 py-2 hover:bg-muted/50"
    >
      {selection?.selectionMode && (
        <span onClick={(event) => event.stopPropagation()}>
          <Checkbox
            checked={selection.isSelected}
            onCheckedChange={() => selection.onSelectToggle()}
            aria-label={t("tasks.selectTask")}
          />
        </span>
      )}
      <span
        className="mt-0.5 flex h-5 w-4 shrink-0 items-start justify-center"
        onClick={(event) => event.stopPropagation()}
      >
        <TaskToggleCheckbox
          checked={task.status === "DONE"}
          pendingTarget={pendingTarget}
          serverSettled={toggleServerSettled?.[task.id] ?? false}
          failed={toggleFailed?.[task.id]}
          failedAriaLabel={t("tasks.toggleErrorRetry")}
          onToggleAnimationComplete={() => onToggleAnimationComplete?.(task.id)}
          onToggle={() => onToggle(task)}
          ariaLabel={t("tasks.markDone")}
        />
      </span>
      <TaskRowSummary
        task={task}
        areaColor={areaColor}
        showCompletedChrome={showCompletedChrome}
        actualMin={actualMin}
      />
      {onStartTimer && onStopTimer && (
        <TaskTimerControl
          taskId={task.id}
          compact
          isActive={activeTaskId === task.id}
          startedAt={activeTaskId === task.id ? (activeStartedAt ?? null) : null}
          onStart={onStartTimer}
          onStop={onStopTimer}
        />
      )}
      <TaskRowTags task={task} />
      <TaskRowOverflowMenu onDelete={() => onDelete(task)} />
    </div>
  );
}
