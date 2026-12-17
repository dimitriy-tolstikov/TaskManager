import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { createWebhook, listWebhooks } from "@/lib/services/webhookService";
import { createWebhookSchema } from "@/lib/validation/webhooks";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    return NextResponse.json(await listWebhooks(session.userId));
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
    const input = createWebhookSchema.parse(await request.json());
    return NextResponse.json(await createWebhook(session.userId, input), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
