import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { applyTemplate } from "@/lib/services/templateService";
import { applyTemplateSchema } from "@/lib/validation/templates";

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const input = applyTemplateSchema.parse(await request.json());
    const tasks = await applyTemplate(session.userId, input);
    return NextResponse.json({ tasks, count: tasks.length }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
