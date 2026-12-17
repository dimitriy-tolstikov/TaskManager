import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { getWorkloadDashboard } from "@/lib/services/workloadDashboardService";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    return NextResponse.json(await getWorkloadDashboard(session.userId));
  } catch (error) {
    return errorResponse(error);
  }
}
