"use client";

import { MoreHorizontal, Repeat } from "lucide-react";

import { TaskTimerControl } from "@/components/tasks/TaskTimerControl";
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

export function TaskRow({
  task,
  areaColor,
  onToggle,
  onOpen,
  onDelete,
  activeTaskId,
  activeStartedAt,
  actualMin,
  onStartTimer,
  onStopTimer,
  selection,
}: TaskRowProps) {
  const isDone = task.status === "DONE";
  const doneSubtasks = task.subtasks.filter((subtask) => subtask.done).length;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(task)}
      onKeyDown={(event) => event.key === "Enter" && onOpen(task)}
      className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 hover:bg-muted/50"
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
      <span onClick={(event) => event.stopPropagation()}>
        <Checkbox
          checked={isDone}
          onCheckedChange={() => onToggle(task)}
          aria-label={t("tasks.markDone")}
        />
      </span>
      <div className="min-w-0 flex-1">
        <div className={cn("truncate text-sm", isDone && "text-muted-foreground line-through")}>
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
              · {formatDueDate(task.dueAt)}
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
