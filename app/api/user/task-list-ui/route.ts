import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { updateUserTaskListUiPreferences } from "@/lib/services/userService";
import { taskListUiPreferencesSchema } from "@/lib/validation/user";

export async function PATCH(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const input = taskListUiPreferencesSchema.parse(await request.json());
    return NextResponse.json(await updateUserTaskListUiPreferences(session.userId, input));
  } catch (error) {
    return errorResponse(error);
  }
}
