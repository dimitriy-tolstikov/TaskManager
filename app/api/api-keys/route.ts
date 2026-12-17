import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { createApiKey, listApiKeys } from "@/lib/services/apiKeyService";
import { createApiKeySchema } from "@/lib/validation/apiKeys";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    return NextResponse.json(await listApiKeys(session.userId));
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
    const input = createApiKeySchema.parse(await request.json());
    return NextResponse.json(await createApiKey(session.userId, input), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
