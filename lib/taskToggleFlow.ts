import type { TaskStatus } from "@prisma/client";
import type { Dispatch, SetStateAction } from "react";

import { TASK_TOGGLE_REQUEST_TIMEOUT_MS } from "@/components/tasks/TaskToggleCheckbox";
import { updateTask, type TaskDto } from "@/lib/apiClient";
import { t } from "@/lib/i18n";

class TaskToggleTimeoutError extends Error {
  constructor() {
    super("toggle-timeout");
    this.name = "TaskToggleTimeoutError";
  }
}

export interface TaskToggleFlowContext {
  setTasks: Dispatch<SetStateAction<TaskDto[]>>;
  setTogglePending: Dispatch<SetStateAction<Record<string, TaskStatus>>>;
  setToggleServerSettled: Dispatch<SetStateAction<Record<string, boolean>>>;
  setToggleFailed: Dispatch<SetStateAction<Record<string, boolean>>>;
  toggleInFlight: Set<string>;
  waitForToggleAnimation: (taskId: string) => Promise<void>;
  completeToggleAnimation: (taskId: string) => void;
}

/** Server race + animation wait; shared by {@link useTaskToggleActions}. */
// eslint-disable-next-line max-lines-per-function -- intentional single async flow
export async function runTaskToggleFlow(task: TaskDto, ctx: TaskToggleFlowContext): Promise<void> {
  if (ctx.toggleInFlight.has(task.id)) {
    return;
  }
  ctx.toggleInFlight.add(task.id);
  const targetStatus: TaskStatus = task.status === "DONE" ? "TODO" : "DONE";
  ctx.setTogglePending((prev) => ({ ...prev, [task.id]: targetStatus }));
  ctx.setToggleServerSettled((prev) => {
    const next = { ...prev };
    delete next[task.id];
    return next;
  });
  ctx.setToggleFailed((prev) => {
    const next = { ...prev };
    delete next[task.id];
    return next;
  });

  let acceptServerResult = true;
  let timeoutId: number | undefined;

  try {
    const serverUpdate = new Promise<TaskDto>((resolve, reject) => {
      void updateTask(task.id, { status: targetStatus })
        .then((result) => {
          if (!acceptServerResult) {
            resolve(result);
            return;
          }
          ctx.setToggleServerSettled((prev) => ({ ...prev, [task.id]: true }));
          resolve(result);
        })
        .catch(reject);
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = window.setTimeout(() => {
        acceptServerResult = false;
        reject(new TaskToggleTimeoutError());
      }, TASK_TOGGLE_REQUEST_TIMEOUT_MS);
    });

    const [updated] = await Promise.all([
      Promise.race([serverUpdate, timeoutPromise]),
      ctx.waitForToggleAnimation(task.id),
    ]);
    if (!acceptServerResult) {
      return;
    }
    ctx.setTasks((current) =>
      current.map((item) => (item.id === task.id ? { ...item, ...updated } : item)),
    );
  } catch (error) {
    if (error instanceof TaskToggleTimeoutError) {
      acceptServerResult = false;
      ctx.completeToggleAnimation(task.id);
      ctx.setToggleFailed((prev) => ({ ...prev, [task.id]: true }));
      window.alert(t("tasks.toggleTimeout"));
      return;
    }
    window.alert(error instanceof Error ? error.message : t("auth.genericError"));
  } finally {
    if (timeoutId !== undefined) {
      window.clearTimeout(timeoutId);
    }
    ctx.toggleInFlight.delete(task.id);
    ctx.completeToggleAnimation(task.id);
    ctx.setToggleServerSettled((prev) => {
      const next = { ...prev };
      delete next[task.id];
      return next;
    });
    ctx.setTogglePending((prev) => {
      const next = { ...prev };
      delete next[task.id];
      return next;
    });
  }
}
