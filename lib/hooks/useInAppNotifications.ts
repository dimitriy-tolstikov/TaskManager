"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  getUnreadNotificationCount,
  listNotifications,
  markNotificationsRead,
  type InAppNotificationDto,
} from "@/lib/apiClient";

const POLL_INTERVAL_MS = 30_000;

export function useInAppNotifications() {
  const [items, setItems] = useState<InAppNotificationDto[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const knownIdsRef = useRef<Set<string>>(new Set());
  const [toastQueue, setToastQueue] = useState<InAppNotificationDto[]>([]);

  const refresh = useCallback(async () => {
    try {
      const [{ items: page }, { count }] = await Promise.all([
        listNotifications({ limit: 40 }),
        getUnreadNotificationCount(),
      ]);
      setItems(page);
      setUnreadCount(count);
      setIsLoading(false);

      const fresh: InAppNotificationDto[] = [];
      for (const item of page) {
        if (knownIdsRef.current.has(item.id)) {
          continue;
        }
        knownIdsRef.current.add(item.id);
        if (!item.readAt && Date.now() - new Date(item.createdAt).getTime() < POLL_INTERVAL_MS * 2) {
          fresh.push(item);
        }
      }
      if (fresh.length > 0) {
        setToastQueue((prev) => [...fresh.reverse(), ...prev]);
      }
    } catch (error) {
      console.error("Failed to load in-app notifications", error);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = setTimeout(() => void refresh(), 0);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    }, POLL_INTERVAL_MS);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [refresh]);

  const dismissToast = useCallback((id: string) => {
    setToastQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const markRead = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) {
        return;
      }
      await markNotificationsRead({ ids });
      const readAt = new Date().toISOString();
      setItems((prev) =>
        prev.map((item) => (ids.includes(item.id) ? { ...item, readAt } : item)),
      );
      setUnreadCount((c) => Math.max(0, c - ids.length));
    },
    [],
  );

  const markAllRead = useCallback(async () => {
    await markNotificationsRead({ all: true });
    const readAt = new Date().toISOString();
    setItems((prev) => prev.map((item) => ({ ...item, readAt: readAt })));
    setUnreadCount(0);
  }, []);

  return {
    items,
    unreadCount,
    isLoading,
    toastQueue,
    dismissToast,
    markRead,
    markAllRead,
    refresh,
  };
}