"use client";

import { AppSidebar } from "@/components/layout/AppSidebar";
import type { AreaDto, TaskFilterState } from "@/lib/apiClient";

interface MobileSidebarDrawerProps {
  open: boolean;
  areas: AreaDto[];
  filters: TaskFilterState;
  userEmail: string;
  onClose: () => void;
  onFiltersChange: (filters: TaskFilterState) => void;
  onDataChanged: () => Promise<void>;
  onOpenSettings?: () => void;
}

export function MobileSidebarDrawer({
  open,
  areas,
  filters,
  userEmail,
  onClose,
  onFiltersChange,
  onDataChanged,
  onOpenSettings,
}: MobileSidebarDrawerProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 sm:hidden" role="dialog" aria-modal="true">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Закрыть меню"
        onClick={onClose}
      />
      <AppSidebar
        areas={areas}
        filters={filters}
        userEmail={userEmail}
        onFiltersChange={onFiltersChange}
        onDataChanged={onDataChanged}
        className="relative z-10 shadow-lg"
        onNavigate={onClose}
        onOpenSettings={onOpenSettings}
      />
    </div>
  );
}
