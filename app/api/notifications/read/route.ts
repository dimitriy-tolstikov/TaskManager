import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { markInAppNotificationsRead } from "@/lib/services/inAppNotificationService";
import { markNotificationsReadSchema } from "@/lib/validation/notifications";

export async function PATCH(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const input = markNotificationsReadSchema.parse(await request.json());
    const updated = await markInAppNotificationsRead(session.userId, input);
    return NextResponse.json({ updated });
  } catch (error) {
    return errorResponse(error);
  }
}