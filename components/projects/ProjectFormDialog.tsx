"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createProject, updateProject, type ProjectDto } from "@/lib/apiClient";

interface ProjectFormDialogProps {
  areaId: string;
  project: ProjectDto | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

/** Mounted only while open, so the form state initializes from props. */
export function ProjectFormDialog({ areaId, project, onClose, onSaved }: ProjectFormDialogProps) {
  const [name, setName] = useState(project?.name ?? "");
  const [archived, setArchived] = useState(project?.archived ?? false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      if (project) {
        await updateProject(project.id, { name, archived });
      } else {
        await createProject({ name, areaId });
      }
      await onSaved();
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Что-то пошло не так");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{project ? "Проект" : "Новый проект"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="project-name">Название</Label>
            <Input
              id="project-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus
            />
          </div>
          {project && (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Checkbox
                checked={archived}
                onCheckedChange={(checked) => setArchived(checked === true)}
              />
              <span>В архиве</span>
            </label>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={isSaving || !name.trim()}>
              Сохранить
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
