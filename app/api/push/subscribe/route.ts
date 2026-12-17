import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { getVapidPublicKey, upsertPushSubscription } from "@/lib/services/pushSubscriptionService";
import { pushSubscribeSchema } from "@/lib/validation/push";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    return NextResponse.json({ publicKey: getVapidPublicKey() });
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
    const input = pushSubscribeSchema.parse(await request.json());
    const userAgent = request.headers.get("user-agent") ?? "";
    const subscription = await upsertPushSubscription(session.userId, input, userAgent);
    return NextResponse.json(subscription, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
