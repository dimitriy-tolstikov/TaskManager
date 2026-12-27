import { describe, expect, it } from "vitest";

import { serializeTask } from "@/lib/mcp/serialize";

describe("serializeTask", () => {
  it("converts dates to ISO strings", () => {
    const due = new Date("2026-06-01T12:00:00.000Z");
    const dto = serializeTask({
      id: "t1",
      projectId: "p1",
      title: "Task",
      description: "",
      status: "TODO",
      priority: "HIGH",
      dueAt: due,
      estimateMin: 30,
      completedAt: null,
      createdAt: due,
      updatedAt: due,
      position: 0,
      recurrenceId: null,
      invoiceId: null,
      subtasks: [],
      reminders: [],
      tags: [],
      project: { id: "p1", name: "Proj", areaId: "a1" },
      recurrence: null,
    });
    expect(dto.dueAt).toBe(due.toISOString());
    expect(dto.createdAt).toBe(due.toISOString());
  });
});
