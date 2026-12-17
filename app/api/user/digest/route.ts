import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { updateUserDigestSettings } from "@/lib/services/userService";
import { digestSettingsSchema } from "@/lib/validation/user";

export async function PATCH(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const input = digestSettingsSchema.parse(await request.json());
    return NextResponse.json(await updateUserDigestSettings(session.userId, input));
  } catch (error) {
    return errorResponse(error);
  }
}
