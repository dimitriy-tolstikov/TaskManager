import { NotFoundError } from "@/lib/errors";
import { getOwnedProject } from "@/lib/services/projectService";
import type { TaskWithRelations } from "@/lib/services/taskInclude";
import { createTask } from "@/lib/services/taskService";
import { getTemplate } from "@/lib/templates/jobSearch";
import type { ApplyTemplateInput } from "@/lib/validation/templates";

export async function applyTemplate(
  userId: string,
  input: ApplyTemplateInput,
): Promise<TaskWithRelations[]> {
  const template = getTemplate(input.templateId);
  if (!template) {
    throw new NotFoundError("Шаблон не найден");
  }
  await getOwnedProject(userId, input.projectId);
  const created: TaskWithRelations[] = [];
  for (const draft of template.tasks) {
    const task = await createTask(userId, {
      title: draft.title,
      description: draft.description,
      projectId: input.projectId,
      status: "BACKLOG",
    });
    created.push(task);
  }
  return created;
}
