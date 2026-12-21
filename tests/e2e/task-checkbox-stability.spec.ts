import { expect, test, type Locator } from "@playwright/test";

import { taskCheckToggleTotalMs } from "../../components/tasks/TaskToggleCheckbox";

test.beforeEach(async ({ page }) => {
  const response = await page.request.post("/api/auth/login", {
    data: { email: "demo@example.com", password: "demo12345" },
  });
  expect(response.ok()).toBe(true);
});

async function expectCheckboxBoxStable(
  checkbox: Locator,
  sampleMs: number,
  intervalMs: number,
  maxDeltaPx: number,
) {
  const baseline = await checkbox.boundingBox();
  expect(baseline).not.toBeNull();
  const { x, y, width, height } = baseline!;
  const steps = Math.ceil(sampleMs / intervalMs);
  for (let step = 0; step < steps; step++) {
    await checkbox.page().waitForTimeout(intervalMs);
    const box = await checkbox.boundingBox();
    expect(box, `sample ${step + 1}/${steps}`).not.toBeNull();
    expect(Math.abs(box!.x - x), `x drift at step ${step + 1}`).toBeLessThanOrEqual(maxDeltaPx);
    expect(Math.abs(box!.y - y), `y drift at step ${step + 1}`).toBeLessThanOrEqual(maxDeltaPx);
    expect(Math.abs(box!.width - width), `width drift at step ${step + 1}`).toBeLessThanOrEqual(
      maxDeltaPx,
    );
    expect(Math.abs(box!.height - height), `height drift at step ${step + 1}`).toBeLessThanOrEqual(
      maxDeltaPx,
    );
  }
}

test("task checkbox bounding box stays fixed through toggle animation", async ({ page }) => {
  const title = `e2e-checkbox-stable-${Date.now()}`;
  await page.goto("/");

  const quickAdd = page.getByLabel("Быстрое добавление задачи");
  await quickAdd.fill(title);
  await quickAdd.press("Enter");
  await expect(page.getByText(title)).toBeVisible();

  const row = page.locator('[role="button"]').filter({ hasText: title });
  const checkbox = row.getByTestId("task-toggle-checkbox");
  await expect(checkbox).toBeVisible();

  const sampleMs = taskCheckToggleTotalMs() + 400;
  await checkbox.click();
  await expectCheckboxBoxStable(checkbox, sampleMs, 50, 1);

  await checkbox.click();
  await expectCheckboxBoxStable(checkbox, sampleMs, 50, 1);

  const listResponse = await page.request.get(`/api/tasks?q=${encodeURIComponent(title)}`);
  const tasks = (await listResponse.json()) as { id: string }[];
  for (const task of tasks) {
    await page.request.delete(`/api/tasks/${task.id}`);
  }
});
