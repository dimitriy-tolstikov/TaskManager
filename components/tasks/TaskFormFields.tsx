"use client";

import type { TaskPriority, TaskStatus } from "@prisma/client";
import { useEffect, useState } from "react";

import { DueDateTimePicker } from "@/components/tasks/DueDateTimePicker";
import { FormSelect } from "@/components/tasks/FormSelect";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { listBillingInvoices, type AreaDto, type BillingInvoiceDto } from "@/lib/apiClient";
import { RECURRENCE_LABELS, type RecurrenceKind } from "@/lib/recurrence";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/taskUtils";

export interface TaskFormState {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  projectId: string;
  dueAt: string;
  estimateMin: string;
  invoiceId: string;
  tags: string;
  recurrence: RecurrenceKind;
}

function invoiceOptionLabel(invoice: BillingInvoiceDto): string {
  const parts = [invoice.label || invoice.id];
  if (invoice.amount !== null && invoice.amount !== undefined && invoice.amount !== "") {
    parts.push(`${invoice.amount}${invoice.currency ? ` ${invoice.currency}` : ""}`);
  }
  if (invoice.sublabel) parts.push(invoice.sublabel);
  if (invoice.status) parts.push(invoice.status);
  return parts.join(" · ");
}

interface TaskFormFieldsProps {
  value: TaskFormState;
  areas: AreaDto[];
  onChange: (patch: Partial<TaskFormState>) => void;
}

function InvoiceField({
  invoiceId,
  onChange,
}: {
  invoiceId: string;
  onChange: (invoiceId: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const [invoices, setInvoices] = useState<BillingInvoiceDto[]>([]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      listBillingInvoices({ q: filter.trim() || undefined })
        .then((result) => {
          if (!cancelled) setInvoices(result.items ?? []);
        })
        .catch(() => {
          if (!cancelled) setInvoices([]);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filter]);

  const options = [...invoices];
  // Preserve an already-saved invoice even when the current filter hides it.
  if (invoiceId && !options.some((invoice) => invoice.id === invoiceId)) {
    options.unshift({ id: invoiceId, label: invoiceId });
  }

  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="task-invoice-filter">Счёт: поиск</Label>
        <Input
          id="task-invoice-filter"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Фильтр счетов billing"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="task-invoice">Счёт</Label>
        <select
          id="task-invoice"
          value={invoiceId}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
        >
          <option value="">Без счёта (legacy)</option>
          {options.map((invoice) => (
            <option key={invoice.id} value={invoice.id}>
              {invoiceOptionLabel(invoice)}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}

const statusOptions = Object.entries(STATUS_LABELS);
const priorityOptions = Object.entries(PRIORITY_LABELS);
const recurrenceOptions = Object.entries(RECURRENCE_LABELS);

export function TaskFormFields({ value, areas, onChange }: TaskFormFieldsProps) {
  const projectOptions: [string, string][] = areas.flatMap((area) =>
    area.projects.map((project): [string, string] => [
      project.id,
      `${area.name} / ${project.name}`,
    ]),
  );

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="task-title">Название</Label>
        <Input
          id="task-title"
          value={value.title}
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="task-description">Описание</Label>
        <Textarea
          id="task-description"
          value={value.description}
          onChange={(event) => onChange({ description: event.target.value })}
          rows={3}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormSelect
          label="Статус"
          value={value.status}
          options={statusOptions}
          onChange={(status) => onChange({ status: status as TaskStatus })}
        />
        <FormSelect
          label="Приоритет"
          value={value.priority}
          options={priorityOptions}
          onChange={(priority) => onChange({ priority: priority as TaskPriority })}
        />
      </div>
      <FormSelect
        label="Проект"
        value={value.projectId}
        options={projectOptions}
        onChange={(projectId) => onChange({ projectId })}
      />
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="task-due">Дедлайн</Label>
          <DueDateTimePicker
            id="task-due"
            value={value.dueAt}
            onChange={(dueAt) => onChange({ dueAt })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="task-estimate">Оценка, мин</Label>
          <Input
            id="task-estimate"
            type="number"
            min={0}
            value={value.estimateMin}
            onChange={(event) => onChange({ estimateMin: event.target.value })}
          />
        </div>
      </div>
      <FormSelect
        label="Повтор"
        value={value.recurrence}
        options={recurrenceOptions}
        onChange={(recurrence) => onChange({ recurrence: recurrence as RecurrenceKind })}
      />
      <InvoiceField invoiceId={value.invoiceId} onChange={(invoiceId) => onChange({ invoiceId })} />
      <div className="space-y-1.5">
        <Label htmlFor="task-tags">Теги (через запятую)</Label>
        <Input
          id="task-tags"
          value={value.tags}
          onChange={(event) => onChange({ tags: event.target.value })}
          placeholder="срочно, дом"
        />
      </div>
    </div>
  );
}
