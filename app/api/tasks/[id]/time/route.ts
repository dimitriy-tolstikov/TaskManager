import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { addManualEntry, listEntriesForTask } from "@/lib/services/timeEntryService";
import { manualTimeEntrySchema } from "@/lib/validation/time";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const { id } = await params;
    return NextResponse.json(await listEntriesForTask(session.userId, id));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, { params }: RouteParams) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const { id } = await params;
    const input = manualTimeEntrySchema.parse(await request.json());
    const entry = await addManualEntry(session.userId, id, input);
    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
