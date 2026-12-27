import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/lib/db";
import { UnauthorizedError, ValidationError } from "@/lib/errors";
import { importExportBundle } from "@/lib/services/importService";
import type { ExportBundleInput } from "@/lib/validation/export";

vi.mock("@/lib/db", () => ({
  db: {
    user: { findUnique: vi.fn() },
    area: { findFirst: vi.fn(), findUnique: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
    project: { findFirst: vi.fn(), findUnique: vi.fn(), upsert: vi.fn() },
    task: { findFirst: vi.fn(), findUnique: vi.fn(), upsert: vi.fn() },
    subtask: { deleteMany: vi.fn(), create: vi.fn() },
    tag: { upsert: vi.fn(), findUnique: vi.fn(), deleteMany: vi.fn() },
    taskTag: { deleteMany: vi.fn(), create: vi.fn() },
    reminder: { deleteMany: vi.fn(), create: vi.fn() },
    recurrenceRule: { findFirst: vi.fn(), findUnique: vi.fn(), upsert: vi.fn() },
    goal: { findFirst: vi.fn(), findUnique: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
    goalTarget: { deleteMany: vi.fn(), create: vi.fn() },
    timeEntry: { findUnique: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));

const areaUpsert = vi.mocked(db.area.upsert);
const areaFindUnique = vi.mocked(db.area.findUnique);

const userId = "user-1";
const email = "me@example.com";

const emptyBundle: ExportBundleInput = {
  exportedAt: new Date().toISOString(),
  user: { email, name: "Me", theme: "system" },
  areas: [],
  goals: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(db.tag.deleteMany).mockResolvedValue({ count: 0 });
  vi.mocked(db.area.deleteMany).mockResolvedValue({ count: 0 });
  vi.mocked(db.goal.deleteMany).mockResolvedValue({ count: 0 });
  vi.mocked(db.timeEntry.deleteMany).mockResolvedValue({ count: 0 });
});

describe("importExportBundle", () => {
  it("rejects bundles from another email", async () => {
    await expect(
      importExportBundle(
        userId,
        email,
        { ...emptyBundle, user: { ...emptyBundle.user, email: "other@example.com" } },
        "merge",
      ),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("rejects merging an area owned by someone else", async () => {
    areaFindUnique.mockResolvedValue({ id: "area-1", userId: "other-user" } as never);

    await expect(
      importExportBundle(
        userId,
        email,
        {
          ...emptyBundle,
          areas: [
            {
              id: "area-1",
              name: "Work",
              color: "#000",
              position: 0,
              projects: [],
            },
          ],
        },
        "merge",
      ),
    ).rejects.toBeInstanceOf(ValidationError);

    expect(areaUpsert).not.toHaveBeenCalled();
  });

  it("blocks merging a DONE task whose paid invoice is bound to another task", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    process.env.BILLING_SERVICE_TOKEN = "test-token";
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        status: "paid",
        object_source: "tasks",
        object_external_id: "task-other",
      }),
    });
    areaFindUnique.mockResolvedValue({ id: "area-1", userId } as never);
    vi.mocked(db.task.findUnique).mockResolvedValue({ id: "task-1", invoiceId: "inv-1" } as never);
    vi.mocked(db.task.findFirst).mockResolvedValue({ id: "task-1" } as never);

    await expect(
      importExportBundle(
        userId,
        email,
        {
          ...emptyBundle,
          areas: [
            {
              id: "area-1",
              name: "Work",
              color: "#000",
              position: 0,
              projects: [
                {
                  id: "project-1",
                  areaId: "area-1",
                  name: "Сайт",
                  tasks: [
                    {
                      id: "task-1",
                      projectId: "project-1",
                      title: "Готовая",
                      status: "DONE",
                      priority: "MED",
                    },
                  ],
                },
              ],
            },
          ],
        },
        "merge",
      ),
    ).rejects.toThrow(/invoice is not bound to this task/);

    expect(db.task.upsert).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
    delete process.env.BILLING_SERVICE_TOKEN;
  });
});
