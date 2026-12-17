"use client";

import { useState } from "react";

import { AreaFormDialog } from "@/components/areas/AreaFormDialog";
import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { ExportMenu } from "@/components/layout/ExportMenu";
import { SidebarArea } from "@/components/layout/SidebarArea";
import { WebhooksPanel } from "@/components/layout/WebhooksPanel";
import { PushSubscribePanel } from "@/components/notifications/PushSubscribePanel";
import { ProjectFormDialog } from "@/components/projects/ProjectFormDialog";
import { Button } from "@/components/ui/button";
import type { AreaDto, ProjectDto, TaskFilterState } from "@/lib/apiClient";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface AppSidebarProps {
  areas: AreaDto[];
  filters: TaskFilterState;
  userEmail: string;
  onFiltersChange: (filters: TaskFilterState) => void;
  onDataChanged: () => Promise<void>;
  className?: string;
  onNavigate?: () => void;
}

type AreaDialogState = { area: AreaDto | null } | null;
type ProjectDialogState = { areaId: string; project: ProjectDto | null } | null;

export function AppSidebar({
  areas,
  filters,
  userEmail,
  onFiltersChange,
  onDataChanged,
  className,
  onNavigate,
}: AppSidebarProps) {
  const [areaDialog, setAreaDialog] = useState<AreaDialogState>(null);
  const [projectDialog, setProjectDialog] = useState<ProjectDialogState>(null);

  function handleSelect(areaId?: string, projectId?: string) {
    onFiltersChange({ ...filters, areaId, projectId });
    onNavigate?.();
  }

  return (
    <aside
      className={cn(
        "flex h-screen w-64 shrink-0 flex-col gap-2 border-r border-border bg-background p-3",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="truncate text-sm text-muted-foreground">{userEmail}</span>
        <LogoutButton />
      </div>
      <button
        type="button"
        className={cn(
          "rounded-md px-2 py-1 text-left text-sm font-medium hover:bg-muted",
          !filters.areaId && !filters.projectId && "bg-muted",
        )}
        onClick={() => handleSelect()}
      >
        {t("sidebar.allTasks")}
      </button>
      <nav className="flex-1 overflow-y-auto">
        {areas.map((area) => (
          <SidebarArea
            key={area.id}
            area={area}
            filters={filters}
            onSelect={handleSelect}
            onDataChanged={onDataChanged}
            dialogs={{
              openAreaDialog: (area) => setAreaDialog({ area }),
              openProjectDialog: (areaId, project) =>
                setProjectDialog({ areaId, project: project ?? null }),
            }}
          />
        ))}
      </nav>
      <PushSubscribePanel />
      <WebhooksPanel />
      <ChangePasswordDialog />
      <ExportMenu />
      <Button variant="outline" size="sm" onClick={() => setAreaDialog({ area: null })}>
        {t("sidebar.addArea")}
      </Button>
      {areaDialog && (
        <AreaFormDialog
          area={areaDialog.area}
          onClose={() => setAreaDialog(null)}
          onSaved={onDataChanged}
        />
      )}
      {projectDialog && (
        <ProjectFormDialog
          areaId={projectDialog.areaId}
          project={projectDialog.project}
          onClose={() => setProjectDialog(null)}
          onSaved={onDataChanged}
        />
      )}
    </aside>
  );
}
