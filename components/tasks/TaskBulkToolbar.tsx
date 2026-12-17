"use client";

import type { TaskStatus } from "@prisma/client";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import type { TagDto } from "@/lib/apiClient";
import { bulkUpdateTasks, type BulkUpdateTasksPayload } from "@/lib/client/bulkTasks";
import { STATUS_LABELS } from "@/lib/taskUtils";

interface TaskBulkToolbarProps {
  selectedIds: string[];
  tags: TagDto[];
  onClear: () => void;
  onDone: () => Promise<void>;
}

export function TaskBulkToolbar({ selectedIds, tags, onClear, onDone }: TaskBulkToolbarProps) {
  const [tagName, setTagName] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function runPatch(payload: Omit<BulkUpdateTasksPayload, "taskIds">): Promise<void> {
    setIsSaving(true);
    try {
      await bulkUpdateTasks({ taskIds: selectedIds, ...payload });
      await onDone();
      onClear();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Что-то пошло не так");
    } finally {
      setIsSaving(false);
    }
  }

  if (selectedIds.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 p-2">
      <span className="text-sm text-muted-foreground">Выбрано: {selectedIds.length}</span>
      <Select onValueChange={(value) => void runPatch({ status: value as TaskStatus })}>
        <SelectTrigger className="h-8 w-40" aria-label="Статус для выбранных">
          Статус…
        </SelectTrigger>
        <SelectContent>
          {(Object.entries(STATUS_LABELS) as [TaskStatus, string][]).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex items-center gap-1">
        <Input
          value={tagName}
          onChange={(event) => setTagName(event.target.value)}
          placeholder="Новый тег"
          className="h-8 w-32"
          list="bulk-tag-suggestions"
        />
        <datalist id="bulk-tag-suggestions">
          {tags.map((tag) => (
            <option key={tag.id} value={tag.name} />
          ))}
        </datalist>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={isSaving || !tagName.trim()}
          onClick={() => void runPatch({ addTag: tagName.trim() })}
        >
          + Тег
        </Button>
      </div>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={isSaving}
        onClick={() => void runPatch({ shiftDueDays: 1 })}
      >
        Срок +1 день
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onClear}>
        Снять выбор
      </Button>
    </div>
  );
}
