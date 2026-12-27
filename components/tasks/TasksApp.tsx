"use client";

import { InAppNotificationsProvider } from "@/components/notifications/InAppNotificationsProvider";
import { ConfirmProvider } from "@/components/providers/ConfirmProvider";
import { DateTimePreferencesProvider } from "@/components/providers/DateTimePreferencesProvider";
import { TasksAppContent } from "@/components/tasks/TasksAppContent";
import type { DateTimePreferences } from "@/lib/dateTimePreferences";
import type { TaskListUiPreferences } from "@/lib/taskListUiPreferences";

export function TasksApp({
  userEmail,
  initialTheme,
  initialDateTimePreferences,
  initialTaskListUi,
}: {
  userEmail: string;
  initialTheme?: string;
  initialDateTimePreferences?: Partial<DateTimePreferences>;
  initialTaskListUi?: TaskListUiPreferences;
}) {
  return (
    <ConfirmProvider>
      <DateTimePreferencesProvider initialPreferences={initialDateTimePreferences}>
        <InAppNotificationsProvider>
          <TasksAppContent
            userEmail={userEmail}
            initialTheme={initialTheme}
            initialTaskListUi={initialTaskListUi}
          />
        </InAppNotificationsProvider>
      </DateTimePreferencesProvider>
    </ConfirmProvider>
  );
}
