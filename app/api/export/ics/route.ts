import { NextResponse } from "next/server";
import { z } from "zod";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { buildTasksIcs } from "@/lib/services/icsService";

const querySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const range = querySchema.parse(params);
    const body = await buildTasksIcs(session.userId, range);
    return new NextResponse(body, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'attachment; filename="tasks.ics"',
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
