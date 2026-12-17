import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { createTag, listTags } from "@/lib/services/tagService";
import { createTagSchema } from "@/lib/validation/tags";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    return NextResponse.json(await listTags(session.userId));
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
    const input = createTagSchema.parse(await request.json());
    return NextResponse.json(await createTag(session.userId, input), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
