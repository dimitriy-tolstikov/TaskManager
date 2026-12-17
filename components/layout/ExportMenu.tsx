"use client";

import { Button } from "@/components/ui/button";

export function ExportMenu() {
  return (
    <div className="flex flex-col gap-1">
      <p className="px-1 text-xs text-muted-foreground">Экспорт</p>
      <div className="flex gap-1">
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
      </div>
    </div>
  );
}
