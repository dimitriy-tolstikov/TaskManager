import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { updateUserDateTimePreferences } from "@/lib/services/userService";
import { dateTimePreferencesSchema } from "@/lib/validation/user";

export async function PATCH(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const input = dateTimePreferencesSchema.parse(await request.json());
    return NextResponse.json(await updateUserDateTimePreferences(session.userId, input));
  } catch (error) {
    return errorResponse(error);
  }
}
