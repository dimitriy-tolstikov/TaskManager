import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  resolveTaskCheckDisplayChecked,
  TASK_CHECK_MIN_LOADING_CYCLES,
  TASK_TOGGLE_REQUEST_TIMEOUT_MS,
  TASK_CHECKBOX_LAYER_CLASS,
  TASK_CHECKBOX_STABLE_ROOT_CLASS,
  taskCheckToggleTotalMs,
} from "@/components/tasks/TaskToggleCheckbox";

const repoRoot = path.resolve(import.meta.dirname, "../..");

describe("task toggle checkbox visual stability", () => {
  it("exports fixed root and layer classes", () => {
    expect(TASK_CHECKBOX_STABLE_ROOT_CLASS).toContain("size-4");
    expect(TASK_CHECKBOX_STABLE_ROOT_CLASS).toContain("overflow-hidden");
    expect(TASK_CHECKBOX_LAYER_CLASS).toContain("absolute inset-0");
  });

  it("keeps indicator and stroke overlay in the same absolute layer stack", () => {
    const source = readFileSync(
      path.join(repoRoot, "components/tasks/TaskToggleCheckbox.tsx"),
      "utf8",
    );
    expect(source).toContain("TASK_CHECKBOX_LAYER_CLASS");
    expect(source).not.toMatch(/task-check-native-in/);
    expect(source).toMatch(/CheckboxPrimitive\.Indicator[\s\S]*TASK_CHECKBOX_LAYER_CLASS/);
    expect(source).toMatch(/overlayVisible[\s\S]*TASK_CHECKBOX_LAYER_CLASS/);
  });

  it("exposes a toggle request timeout and error affordance", () => {
    const source = readFileSync(
      path.join(repoRoot, "components/tasks/TaskToggleCheckbox.tsx"),
      "utf8",
    );
    expect(TASK_TOGGLE_REQUEST_TIMEOUT_MS).toBe(10_000);
    expect(source).toContain("task-toggle-checkbox-error");
    expect(source).toContain("AlertCircle");
  });

  it("loops loading stroke animation until the server settles", () => {
    const css = readFileSync(path.join(repoRoot, "app/globals.css"), "utf8");
    expect(css).toMatch(/task-check-path--load-draw[\s\S]*linear infinite/);
    expect(css).toMatch(/task-check-path--load-erase[\s\S]*linear infinite/);
    expect(taskCheckToggleTotalMs()).toBeGreaterThan(0);
    expect(TASK_CHECK_MIN_LOADING_CYCLES).toBe(1);
  });

  it("aligns native checked state with overlay phase during pending toggle", () => {
    expect(resolveTaskCheckDisplayChecked(true, "DONE", "loading")).toBe(false);
    expect(resolveTaskCheckDisplayChecked(true, "DONE", "settle")).toBe(true);
    expect(resolveTaskCheckDisplayChecked(true, "TODO", "loading")).toBe(true);
    expect(resolveTaskCheckDisplayChecked(true, "TODO", "finale")).toBe(false);
    expect(resolveTaskCheckDisplayChecked(false, undefined, null)).toBe(false);
  });

  it("reserves a fixed checkbox slot in the task row", () => {
    const row = readFileSync(path.join(repoRoot, "components/tasks/TaskRow.tsx"), "utf8");
    expect(row).toContain("h-5 w-4");
    expect(row).toContain('task.status === "DONE" && pendingTarget === undefined');
  });
});
