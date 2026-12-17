import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { addManualEntry, startTimer, stopTimer } from "@/lib/services/timeEntryService";

vi.mock("@/lib/db", () => ({
  db: {
    task: { findFirst: vi.fn() },
    timeEntry: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));

vi.mock("@/lib/services/taskService", () => ({
  getOwnedTask: vi.fn().mockResolvedValue({ id: "task-1", estimateMin: 60 }),
}));

const timeEntryFindFirst = vi.mocked(db.timeEntry.findFirst);
const timeEntryCreate = vi.mocked(db.timeEntry.create);
const timeEntryUpdate = vi.mocked(db.timeEntry.update);

const userId = "user-1";

function as<T>(value: unknown): T {
  return value as T;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("startTimer", () => {
  it("creates an entry when no timer is active", async () => {
    timeEntryFindFirst.mockResolvedValue(null);
    timeEntryCreate.mockResolvedValue(as({ id: "entry-1", taskId: "task-1" }));

    await startTimer(userId, "task-1");

    expect(timeEntryCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: { userId, taskId: "task-1" } }),
    );
  });

  it("rejects starting on another task while a timer runs", async () => {
    timeEntryFindFirst.mockResolvedValue(as({ id: "entry-1", taskId: "task-other" }));

    await expect(startTimer(userId, "task-1")).rejects.toBeInstanceOf(ConflictError);
    expect(timeEntryCreate).not.toHaveBeenCalled();
  });
});

describe("stopTimer", () => {
  it("throws when there is no active timer", async () => {
    timeEntryFindFirst.mockResolvedValue(null);

    await expect(stopTimer(userId)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("closes the active entry with duration", async () => {
    const startedAt = new Date("2026-01-01T10:00:00Z");
    timeEntryFindFirst.mockResolvedValue(
      as({ id: "entry-1", taskId: "task-1", userId, startedAt, endedAt: null, durationMin: null }),
    );
    timeEntryUpdate.mockResolvedValue(as({ id: "entry-1" }));

    await stopTimer(userId);

    expect(timeEntryUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "entry-1" },
        data: expect.objectContaining({ durationMin: expect.any(Number) }),
      }),
    );
  });
});

describe("addManualEntry", () => {
  it("stores duration and end time", async () => {
    timeEntryCreate.mockResolvedValue(as({ id: "entry-2" }));

    await addManualEntry(userId, "task-1", { durationMin: 30 });

    const data = timeEntryCreate.mock.calls[0][0].data;
    expect(data.durationMin).toBe(30);
    expect(data.endedAt).not.toBeNull();
  });
});
