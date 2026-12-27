import { TaskStatus } from "@prisma/client";
import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { checkServiceToken } from "@/lib/serviceToken";

const TASK_STATUSES = new Set<string>(Object.values(TaskStatus));

function parseLimit(raw: string | null): number {
  const parsed = raw === null ? NaN : Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) {
    return 50;
  }
  return Math.min(200, Math.max(1, parsed));
}

function parseOffset(raw: string | null): number {
  const parsed = raw === null ? NaN : Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) {
    return 0;
  }
  return Math.max(0, parsed);
}

/**
 * Provider picker for sibling services (e.g. billing binding a task to an
 * invoice). Auth is the shared service token, NOT a user session; proxy.ts
 * lets requests through only when that token is valid.
 */
export async function GET(request: Request) {
  const check = checkServiceToken(request.headers.get("x-service-token"));
  if (check === "unset") {
    return NextResponse.json({ error: "Service token is not configured" }, { status: 503 });
  }
  if (check !== "ok") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const q = params.get("q")?.trim() ?? "";
  const status = params.get("status")?.trim() ?? "";
  if (status && !TASK_STATUSES.has(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  const limit = parseLimit(params.get("limit"));
  const offset = parseOffset(params.get("offset"));

  const where = {
    ...(q ? { title: { contains: q, mode: "insensitive" as const } } : {}),
    ...(status ? { status: status as TaskStatus } : {}),
  };

  const [tasks, total] = await Promise.all([
    db.task.findMany({
      where,
      select: {
        id: true,
        title: true,
        status: true,
        project: { select: { name: true } },
      },
      orderBy: { title: "asc" },
      take: limit,
      skip: offset,
    }),
    db.task.count({ where }),
  ]);

  return NextResponse.json({
    items: tasks.map((task) => ({
      id: task.id,
      label: task.title,
      sublabel: task.project?.name ?? null,
      status: task.status,
    })),
    total,
  });
}
