import { NextResponse } from "next/server";
import { z } from "zod";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { buildExportBundle, buildTasksCsv } from "@/lib/services/exportService";

const formatSchema = z.enum(["json", "csv"]);

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const format = formatSchema.parse(new URL(request.url).searchParams.get("format") ?? "json");
    if (format === "csv") {
      const body = await buildTasksCsv(session.userId);
      return new NextResponse(body, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="tasks.csv"',
        },
      });
    }
    return NextResponse.json(await buildExportBundle(session.userId));
  } catch (error) {
    return errorResponse(error);
  }
}
