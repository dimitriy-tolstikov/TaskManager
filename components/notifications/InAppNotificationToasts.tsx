"use client";

import { X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import type { InAppNotificationDto } from "@/lib/apiClient";
import { cn } from "@/lib/utils";

interface InAppNotificationToastsProps {
  items: InAppNotificationDto[];
  onDismiss: (id: string) => void;
  onOpen: (item: InAppNotificationDto) => void;
}

export function InAppNotificationToasts({ items, onDismiss, onOpen }: InAppNotificationToastsProps) {
  if (items.length === 0) {
    return null;
  }

  const visible = items.slice(0, 4);

  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2 p-0 sm:bottom-6 sm:right-6"
      aria-live="polite"
    >
      {visible.map((item) => (
        <div
          key={item.id}
          className={cn(
            "pointer-events-auto rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-lg",
            "animate-in slide-in-from-bottom-2 fade-in duration-200",
          )}
        >
          <div className="flex items-start gap-2">
            <ToastBody item={item} onOpen={onOpen} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 shrink-0"
              aria-label="Закрыть"
              onClick={() => onDismiss(item.id)}
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

function ToastBody({
  item,
  onOpen,
}: {
  item: InAppNotificationDto;
  onOpen: (item: InAppNotificationDto) => void;
}) {
  const content: ReactNode = (
    <>
      <p className="text-sm font-medium leading-snug">{item.title}</p>
      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.body}</p>
    </>
  );

  if (item.url) {
    return (
      <Link
        href={item.url}
        className="min-w-0 flex-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => onOpen(item)}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className="min-w-0 flex-1 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={() => onOpen(item)}
    >
      {content}
    </button>
  );
}