import { describe, expect, it } from "vitest";

import {
  normalizeTaskListUiPreferences,
  pickPersistedTaskListUi,
  taskListUiToFilterState,
} from "@/lib/taskListUiPreferences";

describe("taskListUiPreferences", () => {
  it("normalizes hideCompleted and sort", () => {
    expect(
      normalizeTaskListUiPreferences({ hideCompleted: true, sort: "dueAsc", unknown: 1 }),
    ).toEqual({ hideCompleted: true, sort: "dueAsc" });
    expect(normalizeTaskListUiPreferences({ sort: "default" })).toEqual({});
  });

  it("maps preferences to filter state", () => {
    expect(
      taskListUiToFilterState({
        hideCompleted: true,
        status: "TODO",
        overdue: true,
      }),
    ).toEqual({
      hideCompleted: true,
      status: "TODO",
      overdue: true,
    });
  });

  it("picks only persisted fields from filters", () => {
    expect(
      pickPersistedTaskListUi({
        areaId: "a1",
        projectId: "p1",
        q: "find me",
        hideCompleted: true,
        sort: "titleAsc",
      }),
    ).toEqual({ hideCompleted: true, sort: "titleAsc" });
  });
});
