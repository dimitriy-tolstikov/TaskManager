import { describe, expect, it, vi } from "vitest";

import type { ActiveTimeEntry } from "@/lib/services/timeEntryService";
import * as timeEntryService from "@/lib/services/timeEntryService";

import { directServiceBackend } from "../src/backend/direct.js";

vi.mock("@/lib/services/timeEntryService", async (importOriginal) => {
  const actual = await importOriginal<typeof timeEntryService>();
  return {
    ...actual,
    startTimer: vi.fn(),
    stopTimer: vi.fn(),
    addManualEntry: vi.fn(),
  };
});

const startTimer = vi.mocked(timeEntryService.startTimer);
const stopTimer = vi.mocked(timeEntryService.stopTimer);
const addManualEntry = vi.mocked(timeEntryService.addManualEntry);

describe("directServiceBackend time tools", () => {
  it("startTimer delegates and serializes", async () => {
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    startTimer.mockResolvedValue({
      id: "e1",
      taskId: "t1",
      userId: "user-1",
      startedAt,
      endedAt: null,
      durationMin: null,
      task: { id: "t1", title: "Work", projectId: "p1", estimateMin: 30 },
    } satisfies ActiveTimeEntry);

    const dto = await directServiceBackend.startTimer("user-1", "t1");
    expect(startTimer).toHaveBeenCalledWith("user-1", "t1");
    expect(dto.task.title).toBe("Work");
  });

  it("stopTimer delegates", async () => {
    stopTimer.mockResolvedValue({
      id: "e1",
      taskId: "t1",
      userId: "user-1",
      startedAt: new Date("2026-01-01T10:00:00.000Z"),
      endedAt: new Date("2026-01-01T11:00:00.000Z"),
      durationMin: 60,
    });

    const dto = await directServiceBackend.stopTimer("user-1");
    expect(dto.durationMin).toBe(60);
  });

  it("addManualTimeEntry delegates", async () => {
    addManualEntry.mockResolvedValue({
      id: "e2",
      taskId: "t1",
      userId: "user-1",
      startedAt: new Date(),
      endedAt: new Date(),
      durationMin: 15,
    });

    await directServiceBackend.addManualTimeEntry("user-1", "t1", { durationMin: 15 });
    expect(addManualEntry).toHaveBeenCalledWith("user-1", "t1", { durationMin: 15 });
  });
});
