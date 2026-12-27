"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { InAppNotificationDto } from "@/lib/apiClient";
import { formatRelativeTime } from "@/lib/notificationUtils";
import { cn } from "@/lib/utils";

interface NotificationCenterProps {
  items: InAppNotificationDto[];
  unreadCount: number;
  isLoading: boolean;
  onMarkRead: (ids: string[]) => void;
  onMarkAllRead: () => void;
}

export function NotificationCenter({
  items,
  unreadCount,
  isLoading,
  onMarkRead,
  onMarkAllRead,
}: NotificationCenterProps) {
  const [open, setOpen] = useState(false);

  const handleOpenItem = useCallback(
    (item: InAppNotificationDto) => {
      if (!item.readAt) {
        void onMarkRead([item.id]);
      }
      setOpen(false);
    },
    [onMarkRead],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        className={cn(
          buttonVariants({ variant: "outline", size: "icon" }),
          "relative min-h-9 min-w-9",
        )}
        aria-label={unreadCount > 0 ? `Уведомления, непрочитано: ${unreadCount}` : "Уведомления"}
      >
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-medium text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(100vw-2rem,22rem)] p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <span className="text-sm font-medium">Уведомления</span>
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => void onMarkAllRead()}
            >
              Прочитать все
            </Button>
          )}
        </div>
        <ul className="max-h-80 overflow-y-auto py-1">
          {isLoading && items.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-muted-foreground">Загрузка…</li>
          ) : items.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-muted-foreground">
              Пока нет уведомлений
            </li>
          ) : (
            items.map((item) => (
              <NotificationRow key={item.id} item={item} onOpen={handleOpenItem} />
            ))
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function NotificationRow({
  item,
  onOpen,
}: {
  item: InAppNotificationDto;
  onOpen: (item: InAppNotificationDto) => void;
}) {
  const unread = !item.readAt;
  const inner = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className={cn("text-sm leading-snug", unread && "font-medium")}>{item.title}</p>
        {unread && (
          <Badge variant="secondary" className="shrink-0 text-[10px]">
            новое
          </Badge>
        )}
      </div>
      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.body}</p>
      <p className="mt-1 text-[10px] text-muted-foreground">{formatRelativeTime(item.createdAt)}</p>
    </>
  );

  return (
    <li className="border-b border-border/60 last:border-0">
      {item.url ? (
        <Link
          href={item.url}
          className="block px-3 py-2.5 outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
          onClick={() => onOpen(item)}
        >
          {inner}
        </Link>
      ) : (
        <button
          type="button"
          className="block w-full px-3 py-2.5 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
          onClick={() => onOpen(item)}
        >
          {inner}
        </button>
      )}
    </li>
  );
}
