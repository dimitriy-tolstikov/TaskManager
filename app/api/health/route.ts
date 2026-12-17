import { NextResponse } from "next/server";

import { db } from "@/lib/db";

export async function GET() {
  let dbStatus: "ok" | "error" = "error";
  try {
    await db.$queryRaw`SELECT 1`;
    dbStatus = "ok";
  } catch {
    dbStatus = "error";
  }

  const ok = dbStatus === "ok";
  return NextResponse.json({ ok, db: dbStatus }, { status: ok ? 200 : 503 });
}
