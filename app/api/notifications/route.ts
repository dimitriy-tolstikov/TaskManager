import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { listInAppNotifications } from "@/lib/services/inAppNotificationService";
import { listNotificationsQuerySchema } from "@/lib/validation/notifications";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const url = new URL(request.url);
    const query = listNotificationsQuerySchema.parse(Object.fromEntries(url.searchParams));
    return NextResponse.json(await listInAppNotifications(session.userId, query));
  } catch (error) {
    return errorResponse(error);
  }
}