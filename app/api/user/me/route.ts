import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, notFoundResponse, unauthorizedResponse } from "@/lib/http";
import { getUserProfile } from "@/lib/services/userService";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const profile = await getUserProfile(session.userId);
    if (!profile) {
      return notFoundResponse("Пользователь не найден");
    }
    return NextResponse.json(profile);
  } catch (error) {
    return errorResponse(error);
  }
}
