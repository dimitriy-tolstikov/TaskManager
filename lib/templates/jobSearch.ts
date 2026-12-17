export const JOB_SEARCH_TEMPLATE_ID = "job-search";

export interface TemplateTaskDraft {
  title: string;
  description?: string;
}

export interface TaskTemplate {
  id: string;
  label: string;
  tasks: TemplateTaskDraft[];
}

export const jobSearchTemplate: TaskTemplate = {
  id: JOB_SEARCH_TEMPLATE_ID,
  label: "Поиск работы",
  tasks: [
    { title: "Обновить резюме и LinkedIn", description: "Актуальные проекты и метрики" },
    { title: "Составить список целевых компаний" },
    { title: "3 отклика на релевантные вакансии" },
    { title: "Подготовить питч на 2 минуты" },
    { title: "Один нетворкинг-контакт на неделю" },
  ],
};

const templates = new Map<string, TaskTemplate>([[jobSearchTemplate.id, jobSearchTemplate]]);

export function getTemplate(templateId: string): TaskTemplate | undefined {
  return templates.get(templateId);
}

export function listTemplates(): TaskTemplate[] {
  return [...templates.values()];
}
