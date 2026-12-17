"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { t } from "@/lib/i18n";

export type TaskView = "list" | "kanban" | "today" | "calendar" | "goals" | "time";

interface ViewTabsProps {
  view: TaskView;
  onChange: (view: TaskView) => void;
}

export function ViewTabs({ view, onChange }: ViewTabsProps) {
  return (
    <Tabs value={view} onValueChange={(value) => onChange(value as TaskView)}>
      <TabsList>
        <TabsTrigger value="list">{t("views.list")}</TabsTrigger>
        <TabsTrigger value="kanban">{t("views.kanban")}</TabsTrigger>
        <TabsTrigger value="today">{t("views.today")}</TabsTrigger>
        <TabsTrigger value="calendar">{t("views.calendar")}</TabsTrigger>
        <TabsTrigger value="goals">{t("views.goals")}</TabsTrigger>
        <TabsTrigger value="time">{t("views.time")}</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
