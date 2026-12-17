"use client";

import { AppSidebar } from "@/components/layout/AppSidebar";
import { MobileSidebarDrawer } from "@/components/layout/MobileSidebarDrawer";
import { ResizableSidebarShell } from "@/components/layout/ResizableSidebarShell";
import type { AreaDto, TaskFilterState } from "@/lib/apiClient";

interface TasksAppSidebarsProps {
  areas: AreaDto[];
  filters: TaskFilterState;
  userEmail: string;
  mobileSidebarOpen: boolean;
  onMobileSidebarOpenChange: (open: boolean) => void;
  onFiltersChange: (filters: TaskFilterState) => void;
  onDataChanged: () => Promise<void>;
  onOpenSettings: () => void;
}

export function TasksAppSidebars({
  areas,
  filters,
  userEmail,
  mobileSidebarOpen,
  onMobileSidebarOpenChange,
  onFiltersChange,
  onDataChanged,
  onOpenSettings,
}: TasksAppSidebarsProps) {
  return (
    <>
      <ResizableSidebarShell className="hidden sm:block">
        <AppSidebar
          areas={areas}
          filters={filters}
          userEmail={userEmail}
          onFiltersChange={onFiltersChange}
          onDataChanged={onDataChanged}
          onOpenSettings={onOpenSettings}
          className="w-full"
        />
      </ResizableSidebarShell>
      <MobileSidebarDrawer
        open={mobileSidebarOpen}
        areas={areas}
        filters={filters}
        userEmail={userEmail}
        onClose={() => onMobileSidebarOpenChange(false)}
        onFiltersChange={onFiltersChange}
        onDataChanged={onDataChanged}
        onOpenSettings={onOpenSettings}
      />
    </>
  );
}
