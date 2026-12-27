"use client";

import { useState } from "react";

import { ReminderList } from "@/components/tasks/ReminderList";
import { SubtaskList } from "@/components/tasks/SubtaskList";
import { TaskFormFields, type TaskFormState } from "@/components/tasks/TaskFormFields";
import { TaskTimeSection } from "@/components/tasks/TaskTimeSection";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { deleteTask, updateTask, type AreaDto, type TaskDto } from "@/lib/apiClient";
import { useConfirm } from "@/lib/hooks/useConfirm";
import { recurrenceKindFromRrule } from "@/lib/recurrence";
import { toLocalInputValue } from "@/lib/taskUtils";

interface TaskDialogBodyProps {
  task: TaskDto;
  areas: AreaDto[];
  onClose: () => void;
  onChanged: () => Promise<void>;
  activeTaskId: string | null;
  activeStartedAt: string | null;
  onStartTimer: (taskId: string) => Promise<void>;
  onStopTimer: () => Promise<void>;
}

function toFormState(task: TaskDto): TaskFormState {
  return {
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    projectId: task.projectId,
    dueAt: toLocalInputValue(task.dueAt),
    estimateMin: task.estimateMin === null ? "" : String(task.estimateMin),
    invoiceId: task.invoiceId ?? "",
    tags: task.tags.map(({ tag }) => tag.name).join(", "),
    recurrence: recurrenceKindFromRrule(task.recurrence?.rrule),
  };
}

export function TaskDialogBody({
  task,
  areas,
  onClose,
  onChanged,
  activeTaskId,
  activeStartedAt,
  onStartTimer,
  onStopTimer,
}: TaskDialogBodyProps) {
  const confirm = useConfirm();
  const [form, setForm] = useState<TaskFormState>(() => toFormState(task));
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function patch(update: Partial<TaskFormState>) {
    setForm((prev) => ({ ...prev, ...update }));
  }

  async function handleSave() {
    setIsSaving(true);
    setError(null);
    try {
      await updateTask(task.id, {
        title: form.title.trim(),
        description: form.description,
        status: form.status,
        priority: form.priority,
        projectId: form.projectId,
        dueAt: form.dueAt ? new Date(form.dueAt).toISOString() : null,
        estimateMin: form.estimateMin ? Number(form.estimateMin) : null,
        invoiceId: form.invoiceId ? form.invoiceId : null,
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        recurrence: form.recurrence,
      });
      await onChanged();
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Что-то пошло не так");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (
      !(await confirm({
        message: `Удалить задачу «${task.title}»?`,
        destructive: true,
      }))
    ) {
      return;
    }
    await deleteTask(task.id);
    await onChanged();
    onClose();
  }

  return (
    <div className="space-y-4">
      <TaskFormFields value={form} areas={areas} onChange={patch} />
      <TaskTimeSection
        task={task}
        activeTaskId={activeTaskId}
        activeStartedAt={activeStartedAt}
        onStart={onStartTimer}
        onStop={onStopTimer}
        onChanged={onChanged}
      />
      <SubtaskList task={task} onChanged={onChanged} />
      <ReminderList task={task} onChanged={onChanged} />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <DialogFooter>
        <Button variant="destructive" onClick={handleDelete}>
          Удалить
        </Button>
        <Button onClick={handleSave} disabled={isSaving || !form.title.trim()}>
          Сохранить
        </Button>
      </DialogFooter>
    </div>
  );
}
