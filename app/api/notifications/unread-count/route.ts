import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { countUnreadInAppNotifications } from "@/lib/services/inAppNotificationService";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const count = await countUnreadInAppNotifications(session.userId);
    return NextResponse.json({ count });
  } catch (error) {
    return errorResponse(error);
  }
}