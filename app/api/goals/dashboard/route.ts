import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { getDashboard } from "@/lib/services/goalDashboardService";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    return NextResponse.json(await getDashboard(session.userId));
  } catch (error) {
    return errorResponse(error);
  }
}
