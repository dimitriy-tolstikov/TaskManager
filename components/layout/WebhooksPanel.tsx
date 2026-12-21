"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { useConfirm } from "@/lib/hooks/useConfirm";
import { WEBHOOK_EVENT_NAMES, type WebhookEventName } from "@/lib/validation/webhooks";
import {
  createWebhook,
  deleteWebhook,
  listWebhooks,
  type WebhookListItemDto,
} from "@/lib/webhooksClient";

const EVENT_LABELS: Record<WebhookEventName, string> = {
  "task.created": "Создание задачи",
  "task.updated": "Обновление задачи",
};

function WebhookCreateForm({ onCreated }: { onCreated: () => Promise<void> }) {
  const [url, setUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [events, setEvents] = useState<WebhookEventName[]>([...WEBHOOK_EVENT_NAMES]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleEvent(name: WebhookEventName) {
    setEvents((current) =>
      current.includes(name) ? current.filter((e) => e !== name) : [...current, name],
    );
  }

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl || events.length === 0) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await createWebhook({
        url: trimmedUrl,
        secret: secret.trim() || undefined,
        events,
      });
      setUrl("");
      setSecret("");
      await onCreated();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Не удалось создать webhook");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form className="flex flex-col gap-1 px-1" onSubmit={(e) => void handleCreate(e)}>
        <input
          className="rounded-md border border-input bg-background px-2 py-1 text-sm"
          placeholder="https://example.com/hooks/tasks"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          type="url"
          required
        />
        <input
          className="rounded-md border border-input bg-background px-2 py-1 text-sm"
          placeholder="Секрет (опционально, для HMAC)"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          type="password"
          autoComplete="off"
        />
        <div className="flex flex-col gap-0.5 text-xs">
          {WEBHOOK_EVENT_NAMES.map((name) => (
            <label key={name} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={events.includes(name)}
                onChange={() => toggleEvent(name)}
              />
              {EVENT_LABELS[name]} ({name})
            </label>
          ))}
        </div>
        <Button type="submit" variant="outline" size="sm" disabled={loading || events.length === 0}>
          Добавить webhook
        </Button>
      </form>
      {error && <p className="px-1 text-xs text-destructive">{error}</p>}
    </>
  );
}

export function WebhooksPanel() {
  const confirm = useConfirm();
  const [rows, setRows] = useState<WebhookListItemDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setRows(await listWebhooks());
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const data = await listWebhooks();
        if (active) {
          setRows(data);
        }
      } catch (cause: unknown) {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Не удалось загрузить webhooks");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleDelete(id: string) {
    if (!(await confirm({ message: "Удалить этот webhook?", destructive: true }))) {
      return;
    }
    setError(null);
    try {
      await deleteWebhook(id);
      await reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Не удалось удалить webhook");
    }
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-2">
      <p className="px-1 text-xs text-muted-foreground">Webhooks (исходящие события)</p>
      <ul className="space-y-1 px-1 text-xs">
        {rows.length === 0 && <li className="text-muted-foreground">Нет подписок</li>}
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate" title={row.url}>
                {row.url}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void handleDelete(row.id)}
              >
                Удалить
              </Button>
            </div>
            <span className="text-muted-foreground">{row.events.join(", ")}</span>
          </li>
        ))}
      </ul>
      <WebhookCreateForm onCreated={reload} />
      {error && <p className="px-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
