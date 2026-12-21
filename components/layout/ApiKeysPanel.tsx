"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  createApiKey,
  listApiKeys,
  revokeApiKey,
  type ApiKeyListItemDto,
} from "@/lib/apiKeysClient";
import { useConfirm } from "@/lib/hooks/useConfirm";

// eslint-disable-next-line max-lines-per-function -- create/revoke flow with inline list UI
export function ApiKeysPanel() {
  const confirm = useConfirm();
  const [keys, setKeys] = useState<ApiKeyListItemDto[]>([]);
  const [name, setName] = useState("");
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setKeys(await listApiKeys());
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const rows = await listApiKeys();
        if (active) {
          setKeys(rows);
        }
      } catch (cause: unknown) {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Не удалось загрузить ключи");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      return;
    }
    setLoading(true);
    setError(null);
    setCreatedKey(null);
    try {
      const created = await createApiKey(trimmed);
      setCreatedKey(created.key);
      setName("");
      await reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Не удалось создать ключ");
    } finally {
      setLoading(false);
    }
  }

  async function handleRevoke(id: string) {
    if (!(await confirm({ message: "Отозвать этот API-ключ?", destructive: true }))) {
      return;
    }
    setError(null);
    try {
      await revokeApiKey(id);
      await reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Не удалось отозвать ключ");
    }
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-2">
      <p className="px-1 text-xs text-muted-foreground">API-ключи (MCP / автоматизация)</p>
      <ul className="space-y-1 px-1 text-xs">
        {keys.length === 0 && <li className="text-muted-foreground">Нет ключей</li>}
        {keys.map((key) => (
          <li key={key.id} className="flex items-center justify-between gap-2">
            <span className="truncate" title={key.name}>
              {key.name} · {key.prefix}…
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleRevoke(key.id)}
            >
              Отозвать
            </Button>
          </li>
        ))}
      </ul>
      <form className="flex flex-col gap-1 px-1" onSubmit={(e) => void handleCreate(e)}>
        <input
          className="rounded-md border border-input bg-background px-2 py-1 text-sm"
          placeholder="Название ключа"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
        />
        <Button type="submit" variant="outline" size="sm" disabled={loading}>
          Создать ключ
        </Button>
      </form>
      {createdKey && (
        <p className="break-all px-1 text-xs text-foreground">
          Скопируйте ключ (больше не покажем):{" "}
          <code className="rounded bg-muted px-1">{createdKey}</code>
        </p>
      )}
      {error && <p className="px-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
