import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { addReminder, listReminders } from "@/lib/services/reminderService";
import { createReminderSchema } from "@/lib/validation/reminders";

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
    return NextResponse.json(await listReminders(session.userId, id));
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
    const input = createReminderSchema.parse(await request.json());
    return NextResponse.json(await addReminder(session.userId, id, input), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
