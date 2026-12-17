import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { findActiveTimer, startTimer, stopTimer } from "@/lib/services/timeEntryService";
import { startTimerSchema } from "@/lib/validation/time";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    return NextResponse.json(await findActiveTimer(session.userId));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const input = startTimerSchema.parse(await request.json());
    return NextResponse.json(await startTimer(session.userId, input.taskId), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    return NextResponse.json(await stopTimer(session.userId));
  } catch (error) {
    return errorResponse(error);
  }
}
