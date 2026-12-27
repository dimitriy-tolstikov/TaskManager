"use client";

import { Menu } from "lucide-react";

import { GoalsOverdueBadge } from "@/components/goals/GoalsOverdueBadge";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useInAppNotificationsContext } from "@/components/notifications/InAppNotificationsProvider";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import { viewHeading } from "@/components/tasks/tasksAppUtils";
import { ViewTabs, type TaskView } from "@/components/tasks/ViewTabs";
import { Button } from "@/components/ui/button";
import type { AreaDto, TaskFilterState } from "@/lib/apiClient";
import { groupOverdueGoals } from "@/lib/goalGrouping";
import type { useGoalsDashboard } from "@/lib/hooks/useGoalsDashboard";
import { t } from "@/lib/i18n";

interface TasksAppHeaderProps {
  view: TaskView;
  areas: AreaDto[];
  filters: TaskFilterState;
  dashboard: ReturnType<typeof useGoalsDashboard>["dashboard"];
  initialTheme?: string;
  onViewChange: (view: TaskView) => void;
  onOpenSidebar?: () => void;
}

export function TasksAppHeader({
  view,
  areas,
  filters,
  dashboard,
  initialTheme,
  onViewChange,
  onOpenSidebar,
}: TasksAppHeaderProps) {
  const notifications = useInAppNotificationsContext();

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        {onOpenSidebar && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="min-h-11 min-w-11 shrink-0 touch-manipulation sm:hidden"
            aria-label={t("nav.openMenu")}
            onClick={onOpenSidebar}
          >
            <Menu />
          </Button>
        )}
        <h1 className="truncate text-lg font-semibold">{viewHeading(view, areas, filters)}</h1>
      </div>
      <div className="flex items-center gap-3">
        <GoalsOverdueBadge
          count={groupOverdueGoals(dashboard.overdue).length}
          onClick={() => onViewChange("today")}
        />
        <NotificationCenter
          items={notifications.items}
          unreadCount={notifications.unreadCount}
          isLoading={notifications.isLoading}
          onMarkRead={notifications.markRead}
          onMarkAllRead={notifications.markAllRead}
        />
        <ThemeToggle initialTheme={initialTheme} />
        <ViewTabs view={view} onChange={onViewChange} />
      </div>
    </div>
  );
}
