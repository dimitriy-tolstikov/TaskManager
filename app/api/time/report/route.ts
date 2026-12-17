import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { getTimeReport } from "@/lib/services/timeEntryService";
import { timeReportQuerySchema } from "@/lib/validation/time";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const url = new URL(request.url);
    const query = timeReportQuerySchema.parse({
      from: url.searchParams.get("from"),
      to: url.searchParams.get("to"),
    });
    return NextResponse.json(await getTimeReport(session.userId, query));
  } catch (error) {
    return errorResponse(error);
  }
}
