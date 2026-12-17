"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { importData } from "@/lib/apiClient";

export function ExportMenu() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleImportFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    setImporting(true);
    setMessage(null);
    try {
      const text = await file.text();
      const bundle = JSON.parse(text) as unknown;
      const replace = window.confirm(
        "OK — объединить с текущими данными. Отмена — полностью заменить.",
      );
      await importData(bundle, replace ? "merge" : "replace");
      setMessage("Импорт завершён. Обновите страницу.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Импорт не удался");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <p className="px-1 text-xs text-muted-foreground">Экспорт / импорт</p>
      <div className="flex flex-wrap gap-1">
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<a href="/api/export?format=json" />}
        >
          JSON
        </Button>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<a href="/api/export?format=csv" />}
        >
          CSV
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={importing}
          onClick={() => fileInputRef.current?.click()}
        >
          Импорт JSON
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(event) => void handleImportFile(event)}
        />
      </div>
      {message && <p className="px-1 text-xs text-muted-foreground">{message}</p>}
    </div>
  );
}
