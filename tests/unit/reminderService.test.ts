import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/lib/db";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { addReminder, deleteReminder } from "@/lib/services/reminderService";

vi.mock("@/lib/db", () => ({
  db: {
    task: { findFirst: vi.fn() },
    reminder: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

vi.mock("@/lib/services/notificationDeliveryService", () => ({
  deliverTaskReminder: vi.fn(),
}));

const taskFindFirst = vi.mocked(db.task.findFirst);
const reminderFindFirst = vi.mocked(db.reminder.findFirst);
const reminderCreate = vi.mocked(db.reminder.create);
const reminderDelete = vi.mocked(db.reminder.delete);

const userId = "user-1";

function as<T>(value: unknown): T {
  return value as T;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("addReminder", () => {
  it("creates a reminder when task has a due date", async () => {
    taskFindFirst.mockResolvedValue(as({ id: "task-1", dueAt: new Date() }));
    reminderFindFirst.mockResolvedValue(null);
    reminderCreate.mockResolvedValue(as({ id: "rem-1", offsetMin: 60 }));

    await addReminder(userId, "task-1", { offsetMin: 60 });

    expect(reminderCreate.mock.calls[0][0].data).toEqual({ taskId: "task-1", offsetMin: 60 });
  });

  it("rejects reminder without task deadline", async () => {
    taskFindFirst.mockResolvedValue(as({ id: "task-1", dueAt: null }));

    await expect(addReminder(userId, "task-1", { offsetMin: 15 })).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(reminderCreate).not.toHaveBeenCalled();
  });

  it("rejects duplicate offset", async () => {
    taskFindFirst.mockResolvedValue(as({ id: "task-1", dueAt: new Date() }));
    reminderFindFirst.mockResolvedValue(as({ id: "rem-dup" }));

    await expect(addReminder(userId, "task-1", { offsetMin: 15 })).rejects.toBeInstanceOf(
      ValidationError,
    );
  });
});

describe("deleteReminder", () => {
  it("deletes owned reminder", async () => {
    reminderFindFirst.mockResolvedValue(as({ id: "rem-1" }));

    await deleteReminder(userId, "rem-1");

    expect(reminderDelete).toHaveBeenCalledWith({ where: { id: "rem-1" } });
  });

  it("rejects foreign reminder", async () => {
    reminderFindFirst.mockResolvedValue(null);

    await expect(deleteReminder(userId, "rem-x")).rejects.toBeInstanceOf(NotFoundError);
  });
});
