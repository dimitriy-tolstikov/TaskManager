"use client";

import type { TaskPriority, TaskStatus } from "@prisma/client";
import { forwardRef } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import type { TagDto, TaskFilterState } from "@/lib/apiClient";
import { TASK_SORT_LABELS, type TaskSortKey } from "@/lib/taskListDisplay";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/taskUtils";

interface TaskFiltersPanelProps {
  filters: TaskFilterState;
  tags: TagDto[];
  onChange: (filters: TaskFilterState) => void;
}

const ALL = "ALL";

const statusOptions = Object.entries(STATUS_LABELS) as [TaskStatus, string][];
const priorityOptions = Object.entries(PRIORITY_LABELS) as [TaskPriority, string][];
const sortOptions = Object.entries(TASK_SORT_LABELS) as [TaskSortKey, string][];

export const TaskFiltersPanel = forwardRef<HTMLInputElement, TaskFiltersPanelProps>(
  function TaskFiltersPanel({ filters, tags, onChange }, searchRef) {
    function patch(update: Partial<TaskFilterState>) {
      onChange({ ...filters, ...update });
    }

    return (
      <div className="flex flex-wrap items-center gap-2">
        <Input
          ref={searchRef}
          value={filters.q ?? ""}
          onChange={(event) => patch({ q: event.target.value || undefined })}
          placeholder="Поиск…"
          aria-label="Поиск задач"
          className="w-48"
        />
        <Select
          value={filters.status ?? ALL}
          onValueChange={(value) =>
            patch({ status: value === ALL ? undefined : (value as TaskStatus) })
          }
        >
          <SelectTrigger aria-label="Фильтр по статусу">
            {filters.status ? STATUS_LABELS[filters.status] : "Любой статус"}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Любой статус</SelectItem>
            {statusOptions.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filters.priority ?? ALL}
          onValueChange={(value) =>
            patch({ priority: value === ALL ? undefined : (value as TaskPriority) })
          }
        >
          <SelectTrigger aria-label="Фильтр по приоритету">
            {filters.priority ? PRIORITY_LABELS[filters.priority] : "Любой приоритет"}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Любой приоритет</SelectItem>
            {priorityOptions.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {tags.length > 0 && (
          <Select
            value={filters.tag ?? ALL}
            onValueChange={(value) => patch({ tag: !value || value === ALL ? undefined : value })}
          >
            <SelectTrigger aria-label="Фильтр по тегу">{filters.tag ?? "Любой тег"}</SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Любой тег</SelectItem>
              {tags.map((tag) => (
                <SelectItem key={tag.id} value={tag.name}>
                  {tag.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Select
          value={filters.sort ?? "default"}
          onValueChange={(value) =>
            patch({ sort: value === "default" ? undefined : (value as TaskSortKey) })
          }
        >
          <SelectTrigger aria-label="Сортировка задач" className="w-44">
            {filters.sort ? TASK_SORT_LABELS[filters.sort] : TASK_SORT_LABELS.default}
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Label className="flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox
            checked={filters.overdue ?? false}
            onCheckedChange={(checked) => patch({ overdue: checked ? true : undefined })}
          />
          Просроченные
        </Label>
        <Label className="flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox
            checked={filters.hideCompleted ?? false}
            onCheckedChange={(checked) => patch({ hideCompleted: checked ? true : undefined })}
          />
          Скрыть выполненные
        </Label>
      </div>
    );
  },
);
