import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { bulkUpdateTasks } from "@/lib/services/taskService";
import { bulkUpdateTasksSchema } from "@/lib/validation/bulk";

export async function PATCH(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const input = bulkUpdateTasksSchema.parse(await request.json());
    return NextResponse.json(await bulkUpdateTasks(session.userId, input));
  } catch (error) {
    return errorResponse(error);
  }
}
