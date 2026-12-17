import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { updateUserTheme } from "@/lib/services/userService";
import { themeSchema } from "@/lib/validation/user";

export async function PATCH(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const input = themeSchema.parse(await request.json());
    return NextResponse.json(await updateUserTheme(session.userId, input));
  } catch (error) {
    return errorResponse(error);
  }
}
