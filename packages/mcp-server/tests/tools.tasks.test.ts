import { describe, expect, it, vi } from "vitest";

import type { TaskWithRelations } from "@/lib/services/taskInclude";
import * as taskService from "@/lib/services/taskService";

import { directServiceBackend } from "../src/backend/direct.js";

vi.mock("@/lib/services/taskService", async (importOriginal) => {
  const actual = await importOriginal<typeof taskService>();
  return {
    ...actual,
    createTask: vi.fn(),
    listTasks: vi.fn(),
    getTask: vi.fn(),
  };
});

const createTask = vi.mocked(taskService.createTask);
const listTasks = vi.mocked(taskService.listTasks);

describe("directServiceBackend createTask", () => {
  it("delegates to taskService", async () => {
    const createdAt = new Date("2026-01-01T00:00:00.000Z");
    createTask.mockResolvedValue({
      id: "t1",
      projectId: "p1",
      title: "Test",
      description: "",
      status: "BACKLOG",
      priority: "MED",
      dueAt: null,
      estimateMin: null,
      completedAt: null,
      createdAt,
      updatedAt: createdAt,
      position: 0,
      recurrenceId: null,
      invoiceId: null,
      subtasks: [],
      reminders: [],
      tags: [],
      project: { id: "p1", name: "Inbox", areaId: "a1" },
      recurrence: null,
    } satisfies TaskWithRelations);

    const dto = await directServiceBackend.createTask("user-1", { title: "Test" });
    expect(createTask).toHaveBeenCalledWith("user-1", { title: "Test" });
    expect(dto.title).toBe("Test");
    expect(dto.createdAt).toBe(createdAt.toISOString());
  });
});

describe("directServiceBackend listTasks", () => {
  it("caps at 200 rows", async () => {
    const row = {
      id: "t1",
      projectId: "p1",
      title: "x",
      description: "",
      status: "BACKLOG" as const,
      priority: "MED" as const,
      dueAt: null,
      estimateMin: null,
      completedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      position: 0,
      recurrenceId: null,
      invoiceId: null,
      subtasks: [],
      reminders: [],
      tags: [],
      project: { id: "p1", name: "P", areaId: "a1" },
      recurrence: null,
    };
    listTasks.mockResolvedValue(
      Array.from({ length: 250 }, (_, i) => ({ ...row, id: `t${i}` })) as TaskWithRelations[],
    );

    const items = await directServiceBackend.listTasks("user-1", {});
    expect(items).toHaveLength(200);
  });
});
