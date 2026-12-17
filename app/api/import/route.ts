import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { errorResponse, unauthorizedResponse } from "@/lib/http";
import { importExportBundle } from "@/lib/services/importService";
import { exportBundleSchema, importModeSchema } from "@/lib/validation/export";

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  try {
    const url = new URL(request.url);
    const mode = importModeSchema.parse(url.searchParams.get("mode") ?? "merge");
    const bundle = exportBundleSchema.parse(await request.json());
    const user = await db.user.findUniqueOrThrow({
      where: { id: session.userId },
      select: { email: true },
    });
    await importExportBundle(session.userId, user.email, bundle, mode);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
