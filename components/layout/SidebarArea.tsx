"use client";

import { ChevronDown, ChevronRight, MoreHorizontal, Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  deleteArea,
  deleteProject,
  type AreaDto,
  type ProjectDto,
  type TaskFilterState,
} from "@/lib/apiClient";
import { applyJobSearchTemplate } from "@/lib/client/templatesClient";
import { useConfirm } from "@/lib/hooks/useConfirm";
import { jobSearchTemplate } from "@/lib/templates/jobSearch";
import { cn } from "@/lib/utils";

interface SidebarDialogs {
  openAreaDialog: (area: AreaDto) => void;
  openProjectDialog: (areaId: string, project?: ProjectDto) => void;
}

interface SidebarAreaProps {
  area: AreaDto;
  filters: TaskFilterState;
  onSelect: (areaId?: string, projectId?: string) => void;
  onDataChanged: () => Promise<void>;
  dialogs: SidebarDialogs;
}

const itemClass =
  "flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-muted";

function SidebarProjectRow({
  project,
  areaId,
  filters,
  onSelect,
  onDataChanged,
  dialogs,
}: {
  project: ProjectDto;
  areaId: string;
  filters: TaskFilterState;
  onSelect: (areaId?: string, projectId?: string) => void;
  onDataChanged: () => Promise<void>;
  dialogs: SidebarDialogs;
}) {
  const confirm = useConfirm();

  async function handleDeleteProject() {
    if (
      await confirm({
        message: `Удалить проект «${project.name}» со всеми задачами?`,
        destructive: true,
      })
    ) {
      await deleteProject(project.id);
      await onDataChanged();
    }
  }

  async function handleApplyTemplate() {
    if (
      !(await confirm({
        message: `Добавить шаблон «${jobSearchTemplate.label}» в проект «${project.name}»?`,
      }))
    ) {
      return;
    }
    const result = await applyJobSearchTemplate(project.id);
    window.alert(`Создано задач: ${result.count}`);
    await onDataChanged();
  }

  return (
    <div className="group/project flex items-center gap-1">
      <button
        type="button"
        className={cn(itemClass, filters.projectId === project.id && "bg-muted")}
        onClick={() => onSelect(areaId, project.id)}
      >
        <span className="flex-1 truncate text-muted-foreground">{project.name}</span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-xs"
              className="opacity-0 group-hover/project:opacity-100"
              aria-label="Меню проекта"
            />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onClick={() => dialogs.openProjectDialog(areaId, project)}>
            Редактировать
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => void handleApplyTemplate()}>
            Шаблон: {jobSearchTemplate.label}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => void handleDeleteProject()}>
            Удалить
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function SidebarArea({ area, filters, onSelect, onDataChanged, dialogs }: SidebarAreaProps) {
  const confirm = useConfirm();
  const activeProjects = area.projects.filter((project) => !project.archived);
  const archivedProjects = area.projects.filter((project) => project.archived);
  const [archiveOpen, setArchiveOpen] = useState(
    archivedProjects.some((project) => project.id === filters.projectId),
  );

  async function handleDeleteArea() {
    if (
      await confirm({
        message: `Удалить направление «${area.name}» со всеми проектами и задачами?`,
        destructive: true,
      })
    ) {
      await deleteArea(area.id);
      await onDataChanged();
    }
  }

  return (
    <div className="mb-1">
      <div className="group flex items-center gap-1">
        <button
          type="button"
          className={cn(itemClass, filters.areaId === area.id && !filters.projectId && "bg-muted")}
          onClick={() => onSelect(area.id)}
        >
          <span
            className="size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: area.color }}
          />
          <span className="flex-1 truncate font-medium">{area.name}</span>
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-xs" aria-label="Меню направления" />}
          >
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => dialogs.openAreaDialog(area)}>
              Переименовать
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={handleDeleteArea}>
              Удалить
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="ml-4">
        {activeProjects.map((project) => (
          <SidebarProjectRow
            key={project.id}
            project={project}
            areaId={area.id}
            filters={filters}
            onSelect={onSelect}
            onDataChanged={onDataChanged}
            dialogs={dialogs}
          />
        ))}
        {archivedProjects.length > 0 && (
          <div className="mt-1">
            <button
              type="button"
              className={cn(itemClass, "text-xs text-muted-foreground")}
              onClick={() => setArchiveOpen((open) => !open)}
            >
              {archiveOpen ? (
                <ChevronDown className="size-3.5 shrink-0" />
              ) : (
                <ChevronRight className="size-3.5 shrink-0" />
              )}
              <span>Архив ({archivedProjects.length})</span>
            </button>
            {archiveOpen &&
              archivedProjects.map((project) => (
                <SidebarProjectRow
                  key={project.id}
                  project={project}
                  areaId={area.id}
                  filters={filters}
                  onSelect={onSelect}
                  onDataChanged={onDataChanged}
                  dialogs={dialogs}
                />
              ))}
          </div>
        )}
        <button
          type="button"
          className={cn(itemClass, "text-muted-foreground")}
          onClick={() => dialogs.openProjectDialog(area.id)}
        >
          <Plus className="size-3.5" /> Проект
        </button>
      </div>
    </div>
  );
}
