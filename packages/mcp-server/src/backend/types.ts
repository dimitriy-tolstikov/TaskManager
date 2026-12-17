import type {
  ActiveTimeEntryDto,
  AreaDto,
  GoalDto,
  GoalsDashboardDto,
  ProjectDto,
  ReminderDto,
  SubtaskDto,
  TagDto,
  TaskDto,
  TaskTimeSummaryDto,
  TimeEntryDto,
} from "@/lib/apiClient";
import type { CreateAreaInput, UpdateAreaInput } from "@/lib/validation/areas";
import type { CreateGoalInput, UpdateGoalInput } from "@/lib/validation/goals";
import type { CreateProjectInput, UpdateProjectInput } from "@/lib/validation/projects";
import type { CreateReminderInput } from "@/lib/validation/reminders";
import type { CreateSubtaskInput, UpdateSubtaskInput } from "@/lib/validation/subtasks";
import type { CreateTagInput } from "@/lib/validation/tags";
import type { CreateTaskInput, TaskFiltersInput, UpdateTaskInput } from "@/lib/validation/tasks";
import type { ManualTimeEntryInput } from "@/lib/validation/time";

export interface TaskManagerBackend {
  listAreas(userId: string): Promise<AreaDto[]>;
  createArea(userId: string, input: CreateAreaInput): Promise<AreaDto>;
  updateArea(userId: string, id: string, input: UpdateAreaInput): Promise<AreaDto>;
  deleteArea(userId: string, id: string): Promise<{ ok: boolean }>;

  listProjects(userId: string, areaId?: string): Promise<ProjectDto[]>;
  createProject(userId: string, input: CreateProjectInput): Promise<ProjectDto>;
  updateProject(userId: string, id: string, input: UpdateProjectInput): Promise<ProjectDto>;
  deleteProject(userId: string, id: string): Promise<{ ok: boolean }>;

  listTasks(userId: string, filters: TaskFiltersInput): Promise<TaskDto[]>;
  getTask(userId: string, taskId: string): Promise<TaskDto>;
  createTask(userId: string, input: CreateTaskInput): Promise<TaskDto>;
  updateTask(userId: string, taskId: string, input: UpdateTaskInput): Promise<TaskDto>;
  deleteTask(userId: string, taskId: string): Promise<{ ok: boolean }>;

  listTags(userId: string): Promise<TagDto[]>;
  createTag(userId: string, input: CreateTagInput): Promise<TagDto>;

  addSubtask(userId: string, taskId: string, input: CreateSubtaskInput): Promise<SubtaskDto>;
  updateSubtask(userId: string, id: string, input: UpdateSubtaskInput): Promise<SubtaskDto>;
  deleteSubtask(userId: string, id: string): Promise<{ ok: boolean }>;

  listGoals(userId: string): Promise<GoalDto[]>;
  createGoal(userId: string, input: CreateGoalInput): Promise<GoalDto>;
  updateGoal(userId: string, id: string, input: UpdateGoalInput): Promise<GoalDto>;
  deleteGoal(userId: string, id: string): Promise<{ ok: boolean }>;
  goalsDashboard(userId: string): Promise<GoalsDashboardDto>;
  ackGoalInstance(userId: string, instanceId: string): Promise<{ ok: boolean }>;

  getActiveTimer(userId: string): Promise<ActiveTimeEntryDto | null>;
  startTimer(userId: string, taskId: string): Promise<ActiveTimeEntryDto>;
  stopTimer(userId: string): Promise<TimeEntryDto>;
  addManualTimeEntry(
    userId: string,
    taskId: string,
    input: ManualTimeEntryInput,
  ): Promise<TimeEntryDto>;
  getTaskTime(userId: string, taskId: string): Promise<TaskTimeSummaryDto>;

  listReminders(userId: string, taskId: string): Promise<ReminderDto[]>;
  addReminder(userId: string, taskId: string, input: CreateReminderInput): Promise<ReminderDto>;
  deleteReminder(userId: string, reminderId: string): Promise<{ ok: boolean }>;
}
