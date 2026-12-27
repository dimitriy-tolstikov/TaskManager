"use client";

import { createContext, useContext, type ReactNode } from "react";

import { InAppNotificationToasts } from "@/components/notifications/InAppNotificationToasts";
import type { InAppNotificationDto } from "@/lib/apiClient";
import { useInAppNotifications } from "@/lib/hooks/useInAppNotifications";

type InAppNotificationsContextValue = ReturnType<typeof useInAppNotifications>;

const InAppNotificationsContext = createContext<InAppNotificationsContextValue | null>(null);

export function InAppNotificationsProvider({ children }: { children: ReactNode }) {
  const value = useInAppNotifications();

  const handleToastOpen = (item: InAppNotificationDto) => {
    if (!item.readAt) {
      void value.markRead([item.id]);
    }
    value.dismissToast(item.id);
  };

  return (
    <InAppNotificationsContext.Provider value={value}>
      {children}
      <InAppNotificationToasts
        items={value.toastQueue}
        onDismiss={value.dismissToast}
        onOpen={handleToastOpen}
      />
    </InAppNotificationsContext.Provider>
  );
}

export function useInAppNotificationsContext(): InAppNotificationsContextValue {
  const ctx = useContext(InAppNotificationsContext);
  if (!ctx) {
    throw new Error("useInAppNotificationsContext must be used within InAppNotificationsProvider");
  }
  return ctx;
}
